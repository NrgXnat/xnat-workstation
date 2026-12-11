import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import * as path from 'path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { audienceMismatch, EncryptedRefreshTokenStore, OidcSession, OidcSessionEndedError, type RefreshTokenStore } from './oidcSession';

const config = {
  tokenEndpoint: 'https://idp.example.org/token',
  revocationEndpoint: 'https://idp.example.org/revoke',
  clientId: 'xnat-workstation',
  storeKey: 'k',
  resource: 'https://xnat.example.org/xnat',
};

/** An unsigned JWT with these claims (the app reads `aud`; it does not check signatures). */
function jwt(claims: Record<string, unknown>): string {
  const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${part({ alg: 'RS256', typ: 'JWT' })}.${part(claims)}.c2lnbmF0dXJl`;
}

const OTHER = 'https://xnat.other.example';

function tokenResponse(n: number, status = 200): Response {
  return new Response(JSON.stringify({ access_token: `AT${n}`, refresh_token: `RT${n}`, expires_in: 300 }), { status });
}

function memoryStore(initial: Record<string, string> = {}): RefreshTokenStore & { data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    load: (k) => data[k] ?? null,
    save: (k, t) => { data[k] = t; },
    remove: (k) => { delete data[k]; },
  };
}

function form(init: RequestInit | undefined): URLSearchParams {
  return new URLSearchParams(String(init?.body));
}

afterEach(() => {
  vi.useRealTimers();
});

describe('OidcSession', () => {
  it('runs one refresh for concurrent 401s on the same token, and none for a token already replaced', async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => { release = r; });
    const fetch = vi.fn(async () => { await gate; return tokenResponse(2); });
    const session = new OidcSession(config, { fetch, store: null }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });

    const all = Promise.all([1, 2, 3, 4, 5].map(() => session.refreshIfStale('AT1')));
    release();
    expect(await all).toEqual(['AT2', 'AT2', 'AT2', 'AT2', 'AT2']);
    expect(fetch).toHaveBeenCalledTimes(1);

    await expect(session.refreshIfStale('AT1')).resolves.toBe('AT2');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(form(fetch.mock.calls[0][1]).get('refresh_token')).toBe('RT1');
  });

  it('refreshes before handing out a token about to expire', async () => {
    let now = 1_000_000;
    const fetch = vi.fn(async () => tokenResponse(2));
    const session = new OidcSession(config, { fetch, store: null, now: () => now }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });

    await expect(session.getAccessToken()).resolves.toBe('AT1');
    now += 280 * 1000;
    await expect(session.getAccessToken()).resolves.toBe('AT2');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the rotated refresh token, and forgets it when the provider ends the session', async () => {
    const store = memoryStore();
    const fetch = vi.fn()
      .mockResolvedValueOnce(tokenResponse(2))
      .mockResolvedValueOnce(new Response('{"error":"invalid_grant"}', { status: 400 }));
    const session = new OidcSession(config, { fetch, store }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });
    expect(store.data.k).toBe('RT1');

    await session.refresh();
    expect(store.data.k).toBe('RT2');

    await expect(session.refresh()).rejects.toBeInstanceOf(OidcSessionEndedError);
    expect(store.data.k).toBeUndefined();
    await expect(session.refresh()).rejects.toBeInstanceOf(OidcSessionEndedError);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('refreshes a minute ahead of expiry and reports a session the provider has ended', async () => {
    vi.useFakeTimers();
    const onSessionEnded = vi.fn();
    const fetch = vi.fn()
      .mockResolvedValueOnce(tokenResponse(2))
      .mockResolvedValueOnce(new Response('{"error":"invalid_grant"}', { status: 400 }));
    const session = new OidcSession(config, { fetch, store: null, onSessionEnded }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });
    session.startAutoRefresh();

    await vi.advanceTimersByTimeAsync(239 * 1000);
    expect(fetch).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1000);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(session.accessToken).toBe('AT2');

    await vi.advanceTimersByTimeAsync(240 * 1000);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('retries a scheduled refresh that fails for another reason', async () => {
    vi.useFakeTimers();
    const fetch = vi.fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(tokenResponse(2));
    const session = new OidcSession(config, { fetch, store: null }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });
    session.startAutoRefresh();

    await vi.advanceTimersByTimeAsync(240 * 1000);
    await vi.advanceTimersByTimeAsync(30 * 1000);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(session.accessToken).toBe('AT2');
    session.stopAutoRefresh();
  });

  it('sends the server URL as resource on refresh, and not on revocation', async () => {
    const fetch = vi.fn(async (url: string, _init?: RequestInit) => (url === config.tokenEndpoint ? tokenResponse(2) : new Response('', { status: 200 })));
    const session = new OidcSession(config, { fetch, store: null }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });

    await session.refresh();
    await session.revoke();

    expect(fetch.mock.calls.map(([url]) => url)).toEqual([config.tokenEndpoint, config.revocationEndpoint]);
    expect(form(fetch.mock.calls[0][1]).get('resource')).toBe('https://xnat.example.org/xnat');
    expect(form(fetch.mock.calls[1][1]).has('resource')).toBe(false);
  });

  it('revokes the refresh token on sign-out and forgets it', async () => {
    const store = memoryStore();
    const fetch = vi.fn(async () => new Response('', { status: 200 }));
    const session = new OidcSession(config, { fetch, store }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });

    await session.revoke();

    expect(fetch).toHaveBeenCalledWith('https://idp.example.org/revoke', expect.objectContaining({ method: 'POST', credentials: 'omit' }));
    expect(Object.fromEntries(form(fetch.mock.calls[0][1]))).toEqual({
      token: 'RT1',
      token_type_hint: 'refresh_token',
      client_id: 'xnat-workstation',
    });
    expect(store.data.k).toBeUndefined();
  });

  it('a refresh after a 401 that the provider refuses ends the session, says so once, and gives out no more tokens', async () => {
    const onSessionEnded = vi.fn();
    const store = memoryStore();
    const fetch = vi.fn(async () => new Response('{"error":"invalid_grant"}', { status: 400 }));
    const session = new OidcSession(config, { fetch, store, onSessionEnded }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });

    await expect(session.refreshIfStale('AT1')).rejects.toBeInstanceOf(OidcSessionEndedError);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
    expect(store.data).toEqual({});

    // The access token has not expired, but the session is over.
    await expect(session.getAccessToken()).rejects.toBeInstanceOf(OidcSessionEndedError);
    await expect(session.refreshIfStale('AT0')).rejects.toBeInstanceOf(OidcSessionEndedError);
    await expect(session.refresh()).rejects.toBeInstanceOf(OidcSessionEndedError);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('a refresh for a request that returns a token for another server ends the session the same way', async () => {
    let now = 1_000_000;
    const onSessionEnded = vi.fn();
    const store = memoryStore();
    const fetch = vi.fn(async () => new Response(JSON.stringify({ access_token: jwt({ aud: OTHER }), refresh_token: 'RT2', expires_in: 300 }), { status: 200 }));
    const session = new OidcSession(config, { fetch, store, now: () => now, onSessionEnded }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });
    now += 290 * 1000;

    await expect(session.getAccessToken()).rejects.toBeInstanceOf(OidcSessionEndedError);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
    expect(store.data).toEqual({});
    now -= 290 * 1000;
    await expect(session.getAccessToken()).rejects.toBeInstanceOf(OidcSessionEndedError);
    expect(onSessionEnded).toHaveBeenCalledTimes(1);
  });

  it('sign-out ends the session without onSessionEnded, even while a scheduled refresh is out', async () => {
    vi.useFakeTimers();
    const onSessionEnded = vi.fn();
    let answerRefresh!: (r: Response) => void;
    const fetch = vi.fn((url: string) => url === config.tokenEndpoint
      ? new Promise<Response>((resolve) => { answerRefresh = resolve; })
      : Promise.resolve(new Response('', { status: 200 })));
    const session = new OidcSession(config, { fetch, store: null, onSessionEnded }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });
    session.startAutoRefresh();
    await vi.advanceTimersByTimeAsync(240 * 1000);
    expect(fetch).toHaveBeenCalledTimes(1);

    await session.revoke();
    answerRefresh(tokenResponse(2));
    await vi.advanceTimersByTimeAsync(0);

    await expect(session.getAccessToken()).rejects.toBeInstanceOf(OidcSessionEndedError);
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('a refresh that fails for now (a 5xx) does not end the session', async () => {
    const onSessionEnded = vi.fn();
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(tokenResponse(2));
    const session = new OidcSession(config, { fetch, store: null, onSessionEnded }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });

    await expect(session.refreshIfStale('AT1')).rejects.toThrow('Token refresh failed (503)');
    await expect(session.getAccessToken()).resolves.toBe('AT1');
    await expect(session.refreshIfStale('AT1')).resolves.toBe('AT2');
    expect(onSessionEnded).not.toHaveBeenCalled();
  });

  it('does not keep the tokens of a refresh that returns after sign-out', async () => {
    const store = memoryStore();
    let answerRefresh!: (r: Response) => void;
    const fetch = vi.fn((url: string) => url === config.tokenEndpoint
      ? new Promise<Response>((resolve) => { answerRefresh = resolve; })
      : Promise.resolve(new Response('', { status: 200 })));
    const session = new OidcSession(config, { fetch, store }, { accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });

    const refreshing = session.refresh();
    await session.revoke();
    answerRefresh(tokenResponse(2));

    await expect(refreshing).rejects.toBeInstanceOf(OidcSessionEndedError);
    expect(store.data.k).toBeUndefined();
    expect(session.accessToken).toBe('AT1');
  });

  it('restores from a stored refresh token, or returns null without one', async () => {
    const fetch = vi.fn(async () => tokenResponse(2));
    await expect(OidcSession.restore(config, { fetch, store: memoryStore() })).resolves.toBeNull();
    expect(fetch).not.toHaveBeenCalled();

    const session = await OidcSession.restore(config, { fetch, store: memoryStore({ k: 'RT1' }) });
    expect(session?.accessToken).toBe('AT2');
  });
});

describe('audienceMismatch', () => {
  const resource = config.resource;

  it.each([
    ['the resource', resource],
    ['the resource with a trailing slash, an upper-case scheme and host, and the default port', 'HTTPS://XNAT.Example.ORG:443/xnat/'],
    ['the resource and a client-ID audience', [resource, 'XNAT']],
    ['no URL: a client ID', 'xnat-tools'],
    ['no URL: several non-URL audiences', ['XNAT', 'account', 'api://xnat', 'urn:xnat']],
    ['no aud claim', undefined],
  ])('accepts %s', (_label, aud) => {
    expect(audienceMismatch(jwt({ aud }), resource)).toBeNull();
  });

  it.each([
    ['another server', OTHER, OTHER],
    ['another server in a list with the resource', [resource, OTHER], OTHER],
    ['another server among non-URL audiences', ['XNAT', OTHER], OTHER],
    ['another context path', 'https://xnat.example.org/xnat2', 'https://xnat.example.org/xnat2'],
    ['the server root, not its context path', 'https://xnat.example.org', 'https://xnat.example.org'],
    ['a path that differs in case', 'https://xnat.example.org/XNAT', 'https://xnat.example.org/XNAT'],
    ['a host that extends the resource host', 'https://xnat.example.org.other.example/xnat', 'https://xnat.example.org.other.example/xnat'],
    ['another port', 'https://xnat.example.org:8443/xnat', 'https://xnat.example.org:8443/xnat'],
    ['plain http', 'http://xnat.example.org/xnat', 'http://xnat.example.org/xnat'],
  ])('names %s', (_label, aud, named) => {
    expect(audienceMismatch(jwt({ aud }), resource)).toBe(named);
  });

  it('reads nothing from a token that is not a readable JWT', () => {
    expect(audienceMismatch('opaque-token', resource)).toBeNull();
    expect(audienceMismatch('a.b', resource)).toBeNull();
    expect(audienceMismatch('a.b.c.d.e', resource)).toBeNull();
    expect(audienceMismatch('x.not-json.y', resource)).toBeNull();
  });
});

describe('OidcSession audience', () => {
  it('refuses sign-in tokens issued for another server, and keeps no refresh token', () => {
    const store = memoryStore();
    expect(() => new OidcSession(config, { fetch: vi.fn(), store }, { accessToken: jwt({ aud: OTHER }), refreshToken: 'RT1', expiresIn: 300 }))
      .toThrow(new OidcSessionEndedError(`The identity provider issued this sign-in for ${OTHER}, not ${config.resource}. XNAT Workstation did not use it.`));
    expect(store.data).toEqual({});

    const ok = new OidcSession(config, { fetch: vi.fn(), store }, { accessToken: jwt({ aud: [config.resource, 'XNAT'] }), refreshToken: 'RT1', expiresIn: 300 });
    expect(ok.accessToken).toBe(jwt({ aud: [config.resource, 'XNAT'] }));
    expect(store.data).toEqual({ k: 'RT1' });
  });

  it('ends the session when a refresh returns a token for another server', async () => {
    const store = memoryStore();
    const fetch = vi.fn(async () => new Response(JSON.stringify({ access_token: jwt({ aud: OTHER }), refresh_token: 'RT2', expires_in: 300 }), { status: 200 }));
    const session = new OidcSession(config, { fetch, store }, { accessToken: jwt({ aud: config.resource }), refreshToken: 'RT1', expiresIn: 300 });
    expect(store.data).toEqual({ k: 'RT1' });

    await expect(session.refresh()).rejects.toThrow(OidcSessionEndedError);
    expect(store.data).toEqual({});
    expect(session.accessToken).toBe(jwt({ aud: config.resource }));
    await expect(session.refresh()).rejects.toThrow(OidcSessionEndedError);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('does not restore a stored sign-in whose refresh returns a token for another server', async () => {
    const store = memoryStore({ k: 'RT1' });
    const fetch = vi.fn(async () => new Response(JSON.stringify({ access_token: jwt({ aud: OTHER }), refresh_token: 'RT2', expires_in: 300 }), { status: 200 }));
    await expect(OidcSession.restore(config, { fetch, store })).resolves.toBeNull();
    expect(store.data).toEqual({});
  });
});

describe('EncryptedRefreshTokenStore', () => {
  const cipher = (available = true) => ({
    isAvailable: () => available,
    encrypt: (t: string) => Buffer.from(`enc:${t}`),
    decrypt: (b: Buffer) => b.toString().replace(/^enc:/, ''),
  });

  it('keeps tokens encrypted in a file only the user can read', () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), 'xw-tokens-')), 'tokens.json');
    const store = new EncryptedRefreshTokenStore(file, cipher());
    store.save('k', 'secret');

    expect(readFileSync(file, 'utf8')).not.toContain('secret');
    if (process.platform !== 'win32') expect(statSync(file).mode & 0o777).toBe(0o600);
    expect(store.load('k')).toBe('secret');
    store.remove('k');
    expect(store.load('k')).toBeNull();
  });

  it('retain deletes the entries a predicate turns down, and rewrites nothing when it keeps them all', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'xw-tokens-'));
    const file = path.join(dir, 'tokens.json');
    const store = new EncryptedRefreshTokenStore(file, cipher());
    const NEW = JSON.stringify(['https://idp.example.org', 'xnat-workstation', 'https://xnat.example.org', 'https://xnat.example.org']);
    store.save('https://idp.example.org xnat-workstation https://xnat.example.org', 'old');
    store.save(NEW, 'new');

    store.retain((key) => key.startsWith('['));
    expect(Object.keys(JSON.parse(readFileSync(file, 'utf8')))).toEqual([NEW]);
    expect(store.load(NEW)).toBe('new');

    // Written by hand, so a rewrite would change its layout.
    const other = path.join(dir, 'kept.json');
    const text = `{\n  ${JSON.stringify(NEW)}: ${JSON.stringify(Buffer.from('enc:new').toString('base64'))}\n}\n`;
    writeFileSync(other, text);
    new EncryptedRefreshTokenStore(other, cipher()).retain((key) => key.startsWith('['));
    expect(readFileSync(other, 'utf8')).toBe(text);

    // A missing file stays missing.
    const missing = path.join(dir, 'missing.json');
    new EncryptedRefreshTokenStore(missing, cipher()).retain(() => false);
    expect(() => readFileSync(missing)).toThrow();
  });

  it('writes nothing when the system offers no encryption', () => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), 'xw-tokens-')), 'tokens.json');
    new EncryptedRefreshTokenStore(file, cipher(false)).save('k', 'secret');
    expect(() => readFileSync(file)).toThrow();
  });
});
