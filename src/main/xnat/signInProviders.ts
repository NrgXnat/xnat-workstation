/**
 * Which identity provider each server signs in through, as the user has accepted it
 * (docs/authentication.md, "Confirming the identity provider").
 *
 * A server's discovery document names the provider. The app asks the user before signing in
 * through a provider on a different domain from the server, before a server it has not seen signs
 * in through a provider the user has used with another server, and again if a server it knows
 * changes provider.
 */
import * as fs from 'fs';
import * as path from 'path';
import { sameRegistrableDomain, type SignInConfig } from './oidcDiscovery';
import type { XnatProviderConfirmation } from '../../shared/types/xnat';

export interface ProviderMemory {
  get(resource: string): string | undefined;
  set(resource: string, issuer: string): void;
  /** A remembered server other than `except` that signs in through `issuer`, if any. */
  serverUsing(issuer: string, except: string): string | undefined;
}

/** A JSON file of resource → issuer. Nothing secret: both come from public documents. */
export class FileProviderMemory implements ProviderMemory {
  constructor(private readonly file: string) {}

  private read(): Record<string, string> {
    try {
      const data = JSON.parse(fs.readFileSync(this.file, 'utf8')) as unknown;
      if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
      return Object.fromEntries(Object.entries(data).filter(([, v]) => typeof v === 'string')) as Record<string, string>;
    } catch {
      return {};
    }
  }

  get(resource: string): string | undefined {
    return this.read()[resource];
  }

  serverUsing(issuer: string, except: string): string | undefined {
    return Object.entries(this.read()).find(([resource, i]) => i === issuer && resource !== except)?.[0];
  }

  set(resource: string, issuer: string): void {
    const all = this.read();
    if (all[resource] === issuer) return;
    all[resource] = issuer;
    const tmp = `${this.file}.tmp`;
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(tmp, JSON.stringify(all, null, 2), { mode: 0o600 });
      fs.renameSync(tmp, this.file);
    } catch (err) {
      console.warn('[signInProviders] Could not remember the sign-in provider:', err);
    }
  }
}

/**
 * Null when sign-in may go ahead; otherwise what to ask the user. Goes ahead when the provider is
 * the one remembered for this server, when the user has just confirmed this provider, or, for a
 * server not seen before, when the provider is on the server's own registrable domain and the user
 * has not signed in through it on another server. The pairing is remembered after a successful
 * sign-in (`signInWithBrowser()` in sessionManager.ts), not here.
 */
export function checkSignInProvider(
  config: Pick<SignInConfig, 'resource' | 'issuer'>,
  memory: ProviderMemory,
  confirmedProvider?: string,
): XnatProviderConfirmation | null {
  const known = memory.get(config.resource);
  if (known === config.issuer || confirmedProvider === config.issuer) return null;
  const otherServer = known === undefined ? memory.serverUsing(config.issuer, config.resource) : undefined;
  if (known === undefined && otherServer === undefined && sameRegistrableDomain(config.issuer, config.resource)) return null;
  return {
    server: config.resource,
    serverHost: new URL(config.resource).host,
    provider: config.issuer,
    providerHost: new URL(config.issuer).host,
    ...(known !== undefined ? { previousProviderHost: hostOf(known) } : {}),
    ...(otherServer !== undefined ? { otherServerHost: hostOf(otherServer) } : {}),
  };
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}
