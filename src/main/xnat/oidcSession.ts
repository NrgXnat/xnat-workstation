/**
 * The tokens of a browser sign-in, held in the main process only. The access token is refreshed
 * shortly before it expires and once on a 401, with at most one refresh in flight. The refresh
 * token is kept encrypted with the system keychain when there is one, in memory otherwise.
 */
import * as fs from 'fs';
import * as path from 'path';
import type { FetchLike } from './oidcDiscovery';
import { parseTokenResponse, postForm, type TokenSet } from './oidcLogin';

const REFRESH_AHEAD_MS = 60 * 1000;
const EXPIRY_MARGIN_MS = 30 * 1000;
const RETRY_AFTER_FAILURE_MS = 30 * 1000;

export class OidcSessionEndedError extends Error {
  constructor(message = 'The sign-in session has ended') {
    super(message);
    this.name = 'OidcSessionEndedError';
  }
}

export interface RefreshTokenStore {
  load(key: string): string | null;
  save(key: string, token: string): void;
  remove(key: string): void;
}

export interface SystemCipher {
  isAvailable(): boolean;
  encrypt(text: string): Buffer;
  decrypt(data: Buffer): string;
}

/** Refresh tokens in one file, each encrypted with the system keychain. */
export class EncryptedRefreshTokenStore implements RefreshTokenStore {
  constructor(private readonly file: string, private readonly cipher: SystemCipher) {}

  private read(): Record<string, string> {
    try {
      const v = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    } catch {
      return {};
    }
  }

  private write(data: Record<string, string>): void {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
    fs.renameSync(tmp, this.file);
  }

  load(key: string): string | null {
    const v = this.read()[key];
    if (!v || !this.cipher.isAvailable()) return null;
    try {
      return this.cipher.decrypt(Buffer.from(v, 'base64'));
    } catch {
      return null;
    }
  }

  save(key: string, token: string): void {
    if (!this.cipher.isAvailable()) return;
    const data = this.read();
    data[key] = this.cipher.encrypt(token).toString('base64');
    this.write(data);
  }

  remove(key: string): void {
    const data = this.read();
    if (!(key in data)) return;
    delete data[key];
    this.write(data);
  }

  /** Delete every entry whose key `keep` turns down. The file is rewritten only when one is deleted. */
  retain(keep: (key: string) => boolean): void {
    const data = this.read();
    const kept = Object.fromEntries(Object.entries(data).filter(([key]) => keep(key)));
    if (Object.keys(kept).length !== Object.keys(data).length) this.write(kept);
  }
}

export interface OidcSessionConfig {
  tokenEndpoint: string;
  revocationEndpoint?: string;
  clientId: string;
  /** Identifies the stored refresh token: a JSON array of the issuer, client, API URL, and the server URL the user opened. */
  storeKey: string;
  /** The server URL the user opened (the RFC 9728 resource): sent as `resource` on refresh, and see `audienceMismatch`. */
  resource: string;
}

/**
 * `scheme://host[:port]/path?query#fragment` with the default port and any trailing slash on the
 * path dropped, or null for a value that is not an http(s) URL.
 */
function normalizeHttpUrl(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
  return `${url.origin}${url.pathname.replace(/\/+$/, '')}${url.search}${url.hash}`;
}

/**
 * The first http(s) URL in the access token's `aud` that is not `resource`, or null. A token that
 * is not a readable JWT, or whose `aud` names no http(s) URL (a client ID, `XNAT`), gives null.
 * Scheme and host are compared case-insensitively, the path exactly, after dropping the default
 * port and a trailing slash.
 */
export function audienceMismatch(accessToken: string, resource: string): string | null {
  const parts = accessToken.split('.');
  if (parts.length !== 3) return null;
  let aud: unknown;
  try {
    aud = (JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as { aud?: unknown })?.aud;
  } catch {
    return null;
  }
  const expected = normalizeHttpUrl(resource);
  for (const value of Array.isArray(aud) ? aud : [aud]) {
    if (typeof value !== 'string') continue;
    const normalized = normalizeHttpUrl(value);
    if (normalized !== null && normalized !== expected) return value;
  }
  return null;
}

export interface OidcSessionDeps {
  fetch: FetchLike;
  store: RefreshTokenStore | null;
  now?: () => number;
  /**
   * Called once when a refresh ends the session: the provider refused it (400 or 401), or it
   * returned a token for another server. Not called for `revoke()`.
   */
  onSessionEnded?: () => void;
}

export class OidcSession {
  private token = '';
  private expiresAt = 0;
  private refreshToken: string | null = null;
  private refreshing: Promise<string> | null = null;
  private timer: NodeJS.Timeout | null = null;
  private ended = false;
  private readonly now: () => number;

  constructor(private readonly config: OidcSessionConfig, private readonly deps: OidcSessionDeps, tokens?: TokenSet) {
    this.now = deps.now ?? Date.now;
    if (tokens) this.apply(tokens);
  }

  /** Reconnect from a stored refresh token, or null when there is none or it no longer works. */
  static async restore(config: OidcSessionConfig, deps: OidcSessionDeps): Promise<OidcSession | null> {
    const stored = deps.store?.load(config.storeKey) ?? null;
    if (!stored) return null;
    const session = new OidcSession(config, deps);
    session.refreshToken = stored;
    try {
      await session.refresh();
      return session;
    } catch {
      return null;
    }
  }

  /** The current access token, for the renderer's request interceptor. May be expired. */
  get accessToken(): string {
    return this.token;
  }

  /** A usable access token: refreshed first when it is about to expire. Throws once the session has ended. */
  async getAccessToken(): Promise<string> {
    if (this.ended) throw new OidcSessionEndedError();
    if (this.now() < this.expiresAt - EXPIRY_MARGIN_MS) return this.token;
    return this.refreshIfStale(this.token);
  }

  /**
   * After a 401 with `usedToken`: refresh, unless another request already did, so concurrent
   * 401s cost one refresh. Throws once the session has ended.
   */
  refreshIfStale(usedToken: string): Promise<string> {
    if (this.ended) return Promise.reject(new OidcSessionEndedError());
    if (usedToken !== this.token && this.now() < this.expiresAt - EXPIRY_MARGIN_MS) return Promise.resolve(this.token);
    return this.refresh();
  }

  refresh(): Promise<string> {
    this.refreshing ??= this.doRefresh().finally(() => { this.refreshing = null; });
    return this.refreshing;
  }

  private async doRefresh(): Promise<string> {
    if (this.ended || !this.refreshToken) throw new OidcSessionEndedError();
    const response = await postForm(this.deps.fetch, this.config.tokenEndpoint, {
      grant_type: 'refresh_token',
      refresh_token: this.refreshToken,
      client_id: this.config.clientId,
      resource: this.config.resource,
    });
    // Signed out while the request was out: the tokens it returns must not be kept, or the
    // rotated refresh token would be saved again after revoke() removed it.
    if (this.ended) throw new OidcSessionEndedError();
    if (response.status === 400 || response.status === 401) {
      this.end();
      this.deps.onSessionEnded?.();
      throw new OidcSessionEndedError();
    }
    if (!response.ok) throw new Error(`Token refresh failed (${response.status})`);
    const tokens = parseTokenResponse(await response.json().catch(() => null));
    if (this.ended) throw new OidcSessionEndedError();
    try {
      this.apply(tokens);
    } catch (err) {
      if (this.ended) this.deps.onSessionEnded?.();
      throw err;
    }
    this.schedule();
    return this.token;
  }

  /**
   * Take new tokens. An access token whose `aud` names another server ends the session (the
   * stored refresh token is removed and the new one is not kept) and throws.
   */
  private apply(tokens: TokenSet): void {
    const other = audienceMismatch(tokens.accessToken, this.config.resource);
    if (other !== null) {
      this.end();
      throw new OidcSessionEndedError(
        `The identity provider issued this sign-in for ${other}, not ${this.config.resource}. XNAT Workstation did not use it.`,
      );
    }
    this.token = tokens.accessToken;
    this.expiresAt = this.now() + tokens.expiresIn * 1000;
    if (tokens.refreshToken) {
      this.refreshToken = tokens.refreshToken;
      this.deps.store?.save(this.config.storeKey, tokens.refreshToken);
    }
  }

  private end(): void {
    this.ended = true;
    this.refreshToken = null;
    this.deps.store?.remove(this.config.storeKey);
    this.stopAutoRefresh();
  }

  /** Keep the access token fresh ahead of its expiry until stopped. */
  startAutoRefresh(): void {
    this.schedule();
  }

  private schedule(delayMs = Math.max(this.expiresAt - REFRESH_AHEAD_MS - this.now(), 5000)): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (this.ended || !this.refreshToken) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.refresh().catch((err) => {
        if (!(err instanceof OidcSessionEndedError)) this.schedule(RETRY_AFTER_FAILURE_MS);
      });
    }, delayMs);
  }

  stopAutoRefresh(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /** Sign out: revoke the refresh token at the provider (best effort) and forget it. */
  async revoke(): Promise<void> {
    const token = this.refreshToken;
    this.end();
    if (!token || !this.config.revocationEndpoint) return;
    try {
      await postForm(this.deps.fetch, this.config.revocationEndpoint, {
        token,
        token_type_hint: 'refresh_token',
        client_id: this.config.clientId,
      });
    } catch {
      // The provider is unreachable; the token still expires with the provider's session.
    }
  }
}
