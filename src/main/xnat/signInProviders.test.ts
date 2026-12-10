import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import * as path from 'path';
import { describe, expect, it } from 'vitest';
import { checkSignInProvider, FileProviderMemory, type ProviderMemory } from './signInProviders';

function memory(initial: Record<string, string> = {}): ProviderMemory & { all: Record<string, string> } {
  const all = { ...initial };
  return { all, get: (r) => all[r], set: (r, i) => { all[r] = i; } };
}

const XNAT = 'https://xnat.uni.edu';

describe('checkSignInProvider', () => {
  it('goes ahead, and remembers, for a provider on the server\'s own registrable domain', () => {
    const m = memory();
    expect(checkSignInProvider({ resource: XNAT, issuer: 'https://login.uni.edu/realms/r' }, m)).toBeNull();
    expect(m.all).toEqual({ [XNAT]: 'https://login.uni.edu/realms/r' });
  });

  it('asks for a provider on another domain, naming both hosts, and remembers nothing until confirmed', () => {
    const m = memory();
    expect(checkSignInProvider({ resource: 'https://xnat-uni.example', issuer: 'https://login.uni.edu' }, m)).toEqual({
      server: 'https://xnat-uni.example',
      serverHost: 'xnat-uni.example',
      provider: 'https://login.uni.edu',
      providerHost: 'login.uni.edu',
    });
    expect(m.all).toEqual({});

    expect(checkSignInProvider({ resource: 'https://xnat-uni.example', issuer: 'https://login.uni.edu' }, m, 'https://login.uni.edu')).toBeNull();
    expect(m.all).toEqual({ 'https://xnat-uni.example': 'https://login.uni.edu' });
    expect(checkSignInProvider({ resource: 'https://xnat-uni.example', issuer: 'https://login.uni.edu' }, m)).toBeNull();
  });

  it('a confirmation for one provider does not cover another', () => {
    expect(checkSignInProvider({ resource: XNAT, issuer: 'https://login.other.example' }, memory(), 'https://login.uni.edu')).not.toBeNull();
  });

  it('two tenants of one hosting suffix are different sites (Public Suffix List, private section)', () => {
    expect(checkSignInProvider({ resource: 'https://xnat.github.io', issuer: 'https://login.github.io' }, memory())).not.toBeNull();
  });

  it('asks again, naming the previous provider, when a known server changes provider — even to its own domain', () => {
    const m = memory({ [XNAT]: 'https://login.uni.edu' });
    expect(checkSignInProvider({ resource: XNAT, issuer: 'https://sso.uni.edu' }, m)).toMatchObject({
      providerHost: 'sso.uni.edu',
      previousProviderHost: 'login.uni.edu',
    });
    expect(m.all[XNAT]).toBe('https://login.uni.edu');
  });
});

describe('FileProviderMemory', () => {
  it('keeps pairings in a file only the user can read, and survives a missing or broken file', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'providers-'));
    const file = path.join(dir, 'sign-in-providers.json');
    const m = new FileProviderMemory(file);
    expect(m.get(XNAT)).toBeUndefined();

    m.set(XNAT, 'https://login.uni.edu');
    expect(new FileProviderMemory(file).get(XNAT)).toBe('https://login.uni.edu');
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ [XNAT]: 'https://login.uni.edu' });
    if (process.platform !== 'win32') expect(statSync(file).mode & 0o777).toBe(0o600);

    writeFileSync(file, 'not json');
    expect(m.get(XNAT)).toBeUndefined();
    writeFileSync(file, JSON.stringify({ [XNAT]: 42 }));
    expect(m.get(XNAT)).toBeUndefined();
  });
});
