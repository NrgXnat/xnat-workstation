import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IPC } from '../../shared/ipcChannels';
import { mkdtempSync, readFileSync } from 'fs';
import { tmpdir } from 'os';
import * as path from 'path';

const mocks = vi.hoisted(() => {
  const clientInstances: any[] = [];
  const currentUserProfile = {
    firstName: undefined as string | undefined,
    lastName: undefined as string | undefined,
  };
  class MockXnatAuthError extends Error {
    constructor(message: string) {
      super(message);
      this.name = 'XnatAuthError';
    }
  }

  const XnatClient = vi.fn(function MockXnatClient(this: any, serverUrl: string, bearer?: unknown) {
    this.serverUrl = serverUrl.replace(/\/+$/, '');
    this.currentUsername = '';
    this.isAuthenticated = true;
    this.setAuthFromBrowserLogin = vi.fn(async (opts: { username: string }) => {
      this.currentUsername = opts.username;
    });
    this.disconnect = vi.fn(async () => undefined);
    this.getCurrentUserProfile = vi.fn(async () => ({ ...currentUserProfile }));
    this.validateSession = vi.fn(async () => this.currentUsername || null);
    this.clearCookies = vi.fn();
    this.markDisconnected = vi.fn(() => {
      this.isAuthenticated = false;
    });
    this.bearer = bearer;
    this.rawRequest = vi.fn(async () => {
      const next = usernameResponses.shift() ?? new Response('dan', { status: 200 });
      if (next instanceof Error) throw next;
      return next;
    });
    this.setBearerUsername = vi.fn((username: string) => {
      this.currentUsername = username;
    });
    clientInstances.push(this);
  });
  const usernameResponses: Array<Response | Error> = [];
  const keychain = { available: false, userData: '/tmp' };

  const windows = [{ webContents: { send: vi.fn() }, focus: vi.fn() }, { webContents: { send: vi.fn() }, focus: vi.fn() }];
  return {
    XnatClient,
    XnatAuthError: MockXnatAuthError,
    clientInstances,
    currentUserProfile,
    openBrowserLogin: vi.fn(),
    windows,
    onBeforeSendHeaders: vi.fn(),
    onHeadersReceived: vi.fn(),
    discoverSignIn: vi.fn(async () => null as unknown),
    authorizeInBrowser: vi.fn(),
    fetch: vi.fn(async () => new Response('', { status: 200 })),
    usernameResponses,
    keychain,
    edition: null as { issuersWithoutIss?: string[] } | null,
  };
});

vi.mock('../ipc/moduleHandlers', () => ({
  currentEdition: () => mocks.edition,
}));

vi.mock('./oidcDiscovery', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./oidcDiscovery')>()),
  discoverSignIn: mocks.discoverSignIn,
}));

vi.mock('./oidcLogin', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./oidcLogin')>()),
  authorizeInBrowser: mocks.authorizeInBrowser,
}));

vi.mock('./xnatClient', () => ({
  XnatClient: mocks.XnatClient,
  XnatAuthError: mocks.XnatAuthError,
  NON_BROWSER_USER_AGENT: 'XNATWorkstation/test',
  summarizeErrorBody: (body: string) => body,
}));

vi.mock('./browserLogin', () => ({
  openBrowserLogin: mocks.openBrowserLogin,
}));

vi.mock('electron', () => ({
  app: { isPackaged: true, getPath: () => mocks.keychain.userData },
  shell: { openExternal: vi.fn(async () => undefined) },
  safeStorage: {
    isEncryptionAvailable: () => mocks.keychain.available,
    getSelectedStorageBackend: () => 'gnome_libsecret',
    encryptString: (text: string) => Buffer.from(`enc:${text}`),
    decryptString: (data: Buffer) => data.toString().replace(/^enc:/, ''),
  },
  session: {
    defaultSession: {
      fetch: mocks.fetch,
      webRequest: {
        onBeforeSendHeaders: mocks.onBeforeSendHeaders,
        onHeadersReceived: mocks.onHeadersReceived,
      },
      cookies: {
        get: vi.fn(async () => []),
      },
    },
  },
  BrowserWindow: {
    getAllWindows: vi.fn(() => mocks.windows),
  },
}));

describe('sessionManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.clientInstances.length = 0;
    mocks.usernameResponses.length = 0;
    mocks.discoverSignIn.mockResolvedValue(null);
    mocks.currentUserProfile.firstName = undefined;
    mocks.currentUserProfile.lastName = undefined;
    mocks.openBrowserLogin.mockResolvedValue({
      jsessionId: 'jsession',
      username: 'dan',
      serverCookies: [],
      csrfToken: null,
    });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('logs in via browser flow, wires interceptors, and runs keepalive', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    const result = await sessionManager.browserLogin('https://xnat.example/');
    expect(result.success).toBe(true);
    expect(result.connection?.serverUrl).toBe('https://xnat.example');
    expect(result.connection?.username).toBe('dan');
    expect(sessionManager.isConnected()).toBe(true);
    expect(mocks.openBrowserLogin).toHaveBeenCalledWith('https://xnat.example/');

    const client = mocks.clientInstances[0];
    expect(client.setAuthFromBrowserLogin).toHaveBeenCalledWith({
      jsessionId: 'jsession',
      username: 'dan',
      serverCookies: [],
      csrfToken: null,
    });
    expect(client.getCurrentUserProfile).toHaveBeenCalledTimes(1);
    expect(mocks.onBeforeSendHeaders).toHaveBeenCalledWith(
      { urls: ['https://xnat.example/*'] },
      expect.any(Function),
    );
    expect(mocks.onHeadersReceived).toHaveBeenCalledWith(
      { urls: ['https://xnat.example/*'] },
      expect.any(Function),
    );

    const beforeSendHandler = mocks.onBeforeSendHeaders.mock.calls[0][1];
    const cb = vi.fn();
    beforeSendHandler({ url: 'https://xnat.example/wado', requestHeaders: { Accept: '*/*' } }, cb);
    // Handler is async (reads from cookie jar) — flush microtasks
    await vi.advanceTimersByTimeAsync(0);
    expect(cb).toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);
    expect(client.validateSession).toHaveBeenCalled();
  });

  it('includes optional first and last name in connection info when the profile lookup succeeds', async () => {
    mocks.currentUserProfile.firstName = 'Jane';
    mocks.currentUserProfile.lastName = 'Doe';

    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    const result = await sessionManager.browserLogin('https://xnat.example/');
    expect(result.connection).toMatchObject({
      username: 'dan',
      firstName: 'Jane',
      lastName: 'Doe',
    });
  });

  it('injects cookies from the jar on renderer requests', async () => {
    vi.resetModules();
    const { session } = await import('electron');
    const cookieGetMock = session.defaultSession.cookies.get as ReturnType<typeof vi.fn>;
    cookieGetMock.mockResolvedValue([
      { name: 'JSESSIONID', value: 'J1' },
      { name: 'AWSALB', value: 'alb-current' },
    ]);

    const sessionManager = await import('./sessionManager');
    await sessionManager.browserLogin('https://xnat.example/');
    const beforeSendHandler = mocks.onBeforeSendHeaders.mock.calls[0][1];
    const cb = vi.fn();

    beforeSendHandler(
      {
        url: 'https://xnat.example/wado?objectUID=1.2.3',
        requestHeaders: { Accept: '*/*' },
      },
      cb,
    );

    // Handler is async (reads from cookie jar) — flush microtasks
    await vi.advanceTimersByTimeAsync(0);

    expect(cb).toHaveBeenCalledWith({
      requestHeaders: {
        Accept: '*/*',
        Cookie: 'JSESSIONID=J1; AWSALB=alb-current',
      },
    });
  });

  it('validateSession reports valid/invalid correctly and logout tears down state', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    expect(await sessionManager.validateSession()).toEqual({ valid: false });

    await sessionManager.browserLogin('https://xnat.example');
    const client = mocks.clientInstances[0];
    client.validateSession.mockResolvedValueOnce('dan');
    await expect(sessionManager.validateSession()).resolves.toEqual(
      expect.objectContaining({
        valid: true,
        username: 'dan',
      }),
    );

    client.validateSession.mockResolvedValueOnce(null);
    await expect(sessionManager.validateSession()).resolves.toEqual({ valid: false });

    await sessionManager.logout();
    expect(client.disconnect).toHaveBeenCalledTimes(1);
    expect(client.clearCookies).toHaveBeenCalledTimes(1);
    expect(client.markDisconnected).toHaveBeenCalledTimes(1);
    expect(mocks.onBeforeSendHeaders).toHaveBeenLastCalledWith(null);
    expect(mocks.onHeadersReceived).toHaveBeenLastCalledWith(null);
    expect(sessionManager.getConnectionInfo()).toBeNull();
    expect(sessionManager.getClient()).toBeNull();
    expect(sessionManager.isConnected()).toBe(false);
  });

  it('tells listeners when the connection starts and ends (extensions re-check their licences)', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');
    const seen: Array<string | null> = [];
    const off = sessionManager.onConnectionChange((info) => seen.push(info ? info.username : null));
    await sessionManager.browserLogin('https://xnat.example');
    await sessionManager.logout();
    await sessionManager.logout(); // already out: no change, no call
    off();
    await sessionManager.browserLogin('https://xnat.example');
    expect(seen).toEqual([expect.any(String), null]);
  });

  it('handles auth failures once and broadcasts session-expired', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    await sessionManager.browserLogin('https://xnat.example');
    const client = mocks.clientInstances[0];
    const err = new mocks.XnatAuthError('401 Unauthorized');

    sessionManager.handleAuthFailure(err);
    sessionManager.handleAuthFailure(err);

    for (const win of mocks.windows) {
      expect(win.webContents.send).toHaveBeenCalledWith(IPC.XNAT_SESSION_EXPIRED);
      expect(win.webContents.send).toHaveBeenCalledTimes(1);
    }
    expect(client.clearCookies).toHaveBeenCalledTimes(1);
    expect(client.markDisconnected).toHaveBeenCalledTimes(1);
    expect(sessionManager.getConnectionInfo()).toBeNull();
  });

  it('expires session from keepalive and disconnects automatically', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');
    await sessionManager.browserLogin('https://xnat.example');

    const client = mocks.clientInstances[0];
    client.validateSession.mockResolvedValue(null);
    await vi.advanceTimersByTimeAsync(5 * 60 * 1000);

    for (const win of mocks.windows) {
      expect(win.webContents.send).toHaveBeenCalledWith(IPC.XNAT_SESSION_EXPIRED);
    }
    expect(client.clearCookies).toHaveBeenCalledTimes(1);
    expect(client.markDisconnected).toHaveBeenCalledTimes(1);
    expect(sessionManager.isConnected()).toBe(false);
  });

  it('sends current ALB cookies from jar, not stale login-time cookies', async () => {
    // Simulates the ALB refreshing its sticky cookie after login.
    // The interceptor must read from the jar (which has the refreshed cookie)
    // rather than an in-memory snapshot from login time.
    vi.resetModules();
    const { session } = await import('electron');
    const cookieGetMock = session.defaultSession.cookies.get as ReturnType<typeof vi.fn>;

    const sessionManager = await import('./sessionManager');
    await sessionManager.browserLogin('https://xnat.example/');
    const beforeSendHandler = mocks.onBeforeSendHeaders.mock.calls[0][1];

    // First request: jar has login-time cookies
    cookieGetMock.mockResolvedValueOnce([
      { name: 'JSESSIONID', value: 'J1' },
      { name: 'AWSALB', value: 'alb-from-login' },
    ]);
    const cb1 = vi.fn();
    beforeSendHandler(
      { url: 'https://xnat.example/wado?objectUID=1', requestHeaders: {} },
      cb1,
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(cb1).toHaveBeenCalledWith({
      requestHeaders: { Cookie: 'JSESSIONID=J1; AWSALB=alb-from-login' },
    });

    // Second request: jar now has ALB cookie refreshed by a prior response
    cookieGetMock.mockResolvedValueOnce([
      { name: 'JSESSIONID', value: 'J1' },
      { name: 'AWSALB', value: 'alb-refreshed-by-server' },
    ]);
    const cb2 = vi.fn();
    beforeSendHandler(
      { url: 'https://xnat.example/wado?objectUID=2', requestHeaders: {} },
      cb2,
    );
    await vi.advanceTimersByTimeAsync(0);
    expect(cb2).toHaveBeenCalledWith({
      requestHeaders: { Cookie: 'JSESSIONID=J1; AWSALB=alb-refreshed-by-server' },
    });
  });

  it('passes Set-Cookie through so ALB routing stays current', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');
    await sessionManager.browserLogin('https://xnat.example/');

    const headerHandler = mocks.onHeadersReceived.mock.calls[0][1];
    const cb = vi.fn();

    // Simulate a response with ALB + JSESSIONID Set-Cookie headers
    headerHandler(
      {
        responseHeaders: {
          'Content-Type': ['application/dicom'],
          'Set-Cookie': [
            'AWSALB=new-alb-value; Path=/; Expires=Thu, 01 Jan 2099 00:00:00 GMT',
            'JSESSIONID=J1; Path=/; Secure',
          ],
        },
      },
      cb,
    );

    const result = cb.mock.calls[0][0].responseHeaders;
    // All Set-Cookie headers pass through (single source of truth = jar)
    expect(result['Set-Cookie']).toEqual([
      'AWSALB=new-alb-value; Path=/; Expires=Thu, 01 Jan 2099 00:00:00 GMT',
      'JSESSIONID=J1; Path=/; Secure',
    ]);
    // CORS headers injected
    expect(result['Access-Control-Allow-Origin']).toEqual(['*']);
    expect(result['Cross-Origin-Resource-Policy']).toEqual(['cross-origin']);
  });
});

describe('sessionManager browser sign-in', () => {
  const config = {
    resource: 'https://xnat.example.org',
    issuer: 'https://idp.example.org/realms/r',
    clientId: 'xnat-workstation',
    scope: 'openid',
    apiUrl: 'https://xnat-api.example.org',
    webUrl: 'https://xnat.example.org',
    authorizationEndpoint: 'https://idp.example.org/auth',
    tokenEndpoint: 'https://idp.example.org/token',
    revocationEndpoint: 'https://idp.example.org/revoke',
    issRequired: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.clientInstances.length = 0;
    mocks.usernameResponses.length = 0;
    mocks.discoverSignIn.mockResolvedValue(config);
    // A fresh profile per test: the sign-in providers the user accepted are remembered there.
    mocks.keychain.userData = mkdtempSync(path.join(tmpdir(), 'session-manager-test-'));
    mocks.authorizeInBrowser.mockResolvedValue({ accessToken: 'AT1', refreshToken: 'RT1', expiresIn: 300 });
    mocks.openBrowserLogin.mockResolvedValue({ jsessionId: 'j', username: 'dan', serverCookies: [], csrfToken: null });
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses the browser flow when the server publishes a document, in bearer mode against the API URL', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    const result = await sessionManager.browserLogin('https://xnat.example.org');

    expect(result).toMatchObject({
      success: true,
      connection: { serverUrl: 'https://xnat-api.example.org', webUrl: 'https://xnat.example.org', authMode: 'bearer', username: 'dan' },
    });
    expect(mocks.openBrowserLogin).not.toHaveBeenCalled();
    expect(mocks.XnatClient).toHaveBeenCalledWith('https://xnat-api.example.org', expect.anything());
    for (const win of mocks.windows) {
      expect(win.webContents.send).toHaveBeenCalledWith(IPC.XNAT_LOGIN_PROGRESS, { stage: 'browser', host: 'idp.example.org' });
    }

    const beforeSendHandler = mocks.onBeforeSendHeaders.mock.calls[0][1];
    const cb = vi.fn();
    beforeSendHandler({ url: 'https://xnat-api.example.org/data/files/1.dcm', requestHeaders: { Cookie: 'JSESSIONID=x' } }, cb);
    await vi.advanceTimersByTimeAsync(0);
    expect(cb).toHaveBeenCalledWith({ requestHeaders: { Authorization: 'Bearer AT1', 'User-Agent': 'XNATWorkstation/test' } });
  });

  it('asks before signing in through a provider on another domain, and remembers the answer', async () => {
    const elsewhere = { ...config, issuer: 'https://login.other.example', authorizationEndpoint: 'https://login.other.example/auth' };
    mocks.discoverSignIn.mockResolvedValue(elsewhere);
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    const asked = await sessionManager.browserLogin('https://xnat.example.org');
    expect(asked).toEqual({
      success: false,
      confirmProvider: {
        server: 'https://xnat.example.org',
        serverHost: 'xnat.example.org',
        provider: 'https://login.other.example',
        providerHost: 'login.other.example',
      },
    });
    expect(mocks.authorizeInBrowser).not.toHaveBeenCalled();
    expect(mocks.clientInstances).toHaveLength(0);

    const signedIn = await sessionManager.browserLogin('https://xnat.example.org', { confirmedProvider: 'https://login.other.example' });
    expect(signedIn.success).toBe(true);
    await sessionManager.logout();

    // Accepted once, the pairing needs no question; a server that then changes provider asks again.
    expect((await sessionManager.browserLogin('https://xnat.example.org')).success).toBe(true);
    await sessionManager.logout();
    mocks.discoverSignIn.mockResolvedValue({ ...elsewhere, issuer: 'https://login.third.example' });
    expect(await sessionManager.browserLogin('https://xnat.example.org')).toMatchObject({
      success: false,
      confirmProvider: { providerHost: 'login.third.example', previousProviderHost: 'login.other.example' },
    });
  });

  it('a request that leaves the XNAT API loses the token, from the first request on (redirects keep headers)', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');
    mocks.usernameResponses.push(new Error('stop after the first request'));

    await sessionManager.browserLogin('https://xnat.example.org');

    // Installed before the username request, for every URL, and removed when sign-in fails.
    expect(mocks.onBeforeSendHeaders).toHaveBeenCalledWith({ urls: ['*://*/*'] }, expect.any(Function));
    expect(mocks.onHeadersReceived).toHaveBeenCalledWith({ urls: ['https://xnat-api.example.org/*'] }, expect.any(Function));
    const beforeSendHandler = mocks.onBeforeSendHeaders.mock.calls[0][1];
    const cb = vi.fn();
    beforeSendHandler({ url: 'http://elsewhere.example/landed', requestHeaders: { authorization: 'Bearer AT1', Accept: '*/*' } }, cb);
    beforeSendHandler({ url: 'https://xnat-api.example.org.evil/x', requestHeaders: { Authorization: 'Bearer AT1' } }, cb);
    beforeSendHandler({ url: 'https://updates.example/feed', requestHeaders: { Authorization: 'Basic dXNlcg==' } }, cb);
    expect(cb.mock.calls).toEqual([
      [{ requestHeaders: { Accept: '*/*' } }],
      [{ requestHeaders: {} }],
      [{ requestHeaders: { Authorization: 'Basic dXNlcg==' } }],
    ]);
    expect(mocks.onBeforeSendHeaders).toHaveBeenLastCalledWith(null);
  });

  it('refreshes an expired token before a renderer request uses it', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');
    await sessionManager.browserLogin('https://xnat.example.org');
    const beforeSendHandler = mocks.onBeforeSendHeaders.mock.calls[0][1];
    // Asleep past the expiry: the clock moved, the refresh timer has not fired yet.
    vi.setSystemTime(Date.now() + 10 * 60 * 1000);
    mocks.fetch.mockResolvedValueOnce(
      new Response(JSON.stringify({ access_token: 'AT2', refresh_token: 'RT2', expires_in: 300 }), { status: 200 }),
    );

    const cb = vi.fn();
    beforeSendHandler({ url: 'https://xnat-api.example.org/data/files/1.dcm', requestHeaders: {} }, cb);
    await vi.advanceTimersByTimeAsync(0);

    expect(mocks.fetch).toHaveBeenCalledWith(config.tokenEndpoint, expect.anything());
    expect(cb).toHaveBeenCalledWith({ requestHeaders: { Authorization: 'Bearer AT2', 'User-Agent': 'XNATWorkstation/test' } });
  });

  it('skips discovery when asked for the login window', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    const result = await sessionManager.browserLogin('https://xnat.example.org', { useLoginWindow: true });

    expect(result.success).toBe(true);
    expect(mocks.discoverSignIn).not.toHaveBeenCalled();
    expect(mocks.openBrowserLogin).toHaveBeenCalledWith('https://xnat.example.org');
    expect(result.connection?.authMode).toBeUndefined();
  });

  it('opens the login window once for an identity with no XNAT account, then signs in with the token', async () => {
    mocks.usernameResponses.push(
      new Response('no XNAT account is mapped to this OpenID identity', { status: 403 }),
      new Response('newuser', { status: 200 }),
    );
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    const result = await sessionManager.browserLogin('https://xnat.example.org');

    expect(mocks.openBrowserLogin).toHaveBeenCalledTimes(1);
    expect(mocks.openBrowserLogin).toHaveBeenCalledWith('https://xnat.example.org');
    expect(result).toMatchObject({ success: true, connection: { authMode: 'bearer', username: 'newuser' } });
  });

  it('reports a failed browser flow with the login window as the way out', async () => {
    const { OidcLoginError } = await import('./oidcLogin');
    mocks.authorizeInBrowser.mockRejectedValue(new OidcLoginError('Sign-in timed out.'));
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    const result = await sessionManager.browserLogin('https://xnat.example.org');

    expect(result).toEqual({ success: false, error: 'Sign-in timed out.', canUseLoginWindow: true });
    expect(mocks.openBrowserLogin).not.toHaveBeenCalled();
    expect(sessionManager.isConnected()).toBe(false);
  });

  it('does not sign in through a provider that does not advertise iss, unless the edition lists it', async () => {
    mocks.discoverSignIn.mockResolvedValue({ ...config, issRequired: false });
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    expect(await sessionManager.browserLogin('https://xnat.example.org')).toEqual({
      success: false,
      error: 'Browser sign-in is not available for this server: its sign-in provider, idp.example.org, does not identify itself in its sign-in responses.',
      canUseLoginWindow: true,
    });
    expect(mocks.authorizeInBrowser).not.toHaveBeenCalled();

    mocks.edition = { issuersWithoutIss: [config.issuer] };
    try {
      expect((await sessionManager.browserLogin('https://xnat.example.org')).success).toBe(true);
      expect(mocks.authorizeInBrowser).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ issOptional: true }));
      await sessionManager.logout();

      // A provider that advertises iss must send it, listed or not.
      mocks.discoverSignIn.mockResolvedValue(config);
      expect((await sessionManager.browserLogin('https://xnat.example.org')).success).toBe(true);
      expect(mocks.authorizeInBrowser).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ issOptional: false }));
    } finally {
      mocks.edition = null;
    }
  });

  it('refuses a token issued for another server before sending it to XNAT', async () => {
    const part = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const accessToken = `${part({ alg: 'RS256' })}.${part({ aud: 'https://xnat.other.example' })}.c2ln`;
    mocks.authorizeInBrowser.mockResolvedValue({ accessToken, refreshToken: 'RT1', expiresIn: 300 });
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    expect(await sessionManager.browserLogin('https://xnat.example.org')).toEqual({
      success: false,
      error: 'The identity provider issued this sign-in for https://xnat.other.example, not https://xnat.example.org. XNAT Workstation did not use it.',
      canUseLoginWindow: true,
    });
    expect(mocks.clientInstances).toHaveLength(0);
    expect(sessionManager.isConnected()).toBe(false);
  });

  it('remembers the provider only after a successful sign-in, and asks before a new server uses it', async () => {
    const { OidcLoginError } = await import('./oidcLogin');
    const providers = () => {
      try {
        return JSON.parse(readFileSync(path.join(mocks.keychain.userData, 'sign-in-providers.json'), 'utf8'));
      } catch {
        return {};
      }
    };
    const sameDomain = { ...config, resource: 'https://xnat.idp.example.org', issuer: 'https://login.idp.example.org' };
    mocks.discoverSignIn.mockResolvedValue(sameDomain);
    mocks.authorizeInBrowser.mockRejectedValueOnce(new OidcLoginError('Sign-in timed out.'));
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    expect((await sessionManager.browserLogin('https://xnat.idp.example.org')).success).toBe(false);
    expect(providers()).toEqual({});
    expect((await sessionManager.browserLogin('https://xnat.idp.example.org')).success).toBe(true);
    expect(providers()).toEqual({ 'https://xnat.idp.example.org': 'https://login.idp.example.org' });
    await sessionManager.logout();

    mocks.discoverSignIn.mockResolvedValue({ ...sameDomain, resource: 'https://xnat2.idp.example.org' });
    expect(await sessionManager.browserLogin('https://xnat2.idp.example.org')).toMatchObject({
      success: false,
      confirmProvider: { serverHost: 'xnat2.idp.example.org', providerHost: 'login.idp.example.org', otherServerHost: 'xnat.idp.example.org' },
    });
  });

  it('cancels a browser sign-in that is waiting', async () => {
    mocks.authorizeInBrowser.mockImplementation(async (_config: unknown, deps: { signal: AbortSignal }) => {
      const { OidcLoginError } = await import('./oidcLogin');
      await new Promise((_resolve, reject) => {
        deps.signal.addEventListener('abort', () => reject(new OidcLoginError('Login cancelled', true)));
      });
    });
    vi.resetModules();
    const sessionManager = await import('./sessionManager');

    const pending = sessionManager.browserLogin('https://xnat.example.org');
    await vi.advanceTimersByTimeAsync(0);
    sessionManager.cancelLogin();

    await expect(pending).resolves.toEqual({ success: false, error: 'Login cancelled' });
  });

  it('revokes the refresh token on sign-out and sends no JSESSION request', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');
    await sessionManager.browserLogin('https://xnat.example.org');

    await sessionManager.logout();

    const revoke = mocks.fetch.mock.calls.find(([url]) => url === 'https://idp.example.org/revoke');
    expect(revoke).toBeDefined();
    expect(String((revoke![1] as RequestInit).body)).toContain('token=RT1');
    expect(sessionManager.isConnected()).toBe(false);
  });

  describe('with a stored sign-in', () => {
    const tokenEndpointAnswers = (url: string) => Promise.resolve(url === config.tokenEndpoint
      ? new Response(JSON.stringify({ access_token: 'AT2', refresh_token: 'RT2', expires_in: 300 }), { status: 200 })
      : new Response('', { status: 200 }));

    beforeEach(async () => {
      const { mkdtempSync } = await import('fs');
      const { tmpdir } = await import('os');
      const path = await import('path');
      mocks.keychain.available = true;
      mocks.keychain.userData = mkdtempSync(path.join(tmpdir(), 'session-manager-test-'));
      mocks.fetch.mockImplementation(tokenEndpointAnswers);
      // A first sign-in stores RT1.
      vi.resetModules();
      const first = await import('./sessionManager');
      await first.browserLogin('https://xnat.example.org');
      mocks.fetch.mockClear();
    });

    afterEach(() => {
      mocks.keychain.available = false;
      mocks.keychain.userData = '/tmp';
      mocks.fetch.mockImplementation(async () => new Response('', { status: 200 }));
    });

    const revoked = () => mocks.fetch.mock.calls.some(([url]) => url === config.revocationEndpoint);

    it('keeps it when XNAT fails to answer after restoring it', async () => {
      mocks.usernameResponses.push(new Response('Service Unavailable', { status: 503 }));
      vi.resetModules();
      const sessionManager = await import('./sessionManager');

      const result = await sessionManager.browserLogin('https://xnat.example.org');

      expect(result.success).toBe(false);
      expect(mocks.authorizeInBrowser).toHaveBeenCalledTimes(1); // the first sign-in only
      expect(revoked()).toBe(false);

      // The next attempt restores it again rather than going through the browser.
      vi.resetModules();
      const again = await import('./sessionManager');
      await expect(again.browserLogin('https://xnat.example.org')).resolves.toMatchObject({ success: true });
      expect(mocks.authorizeInBrowser).toHaveBeenCalledTimes(1);
    });

    it('keeps a separate stored sign-in for each server URL with the same provider, client, and API URL', async () => {
      const { readFileSync } = await import('fs');
      const path = await import('path');
      const WEB = 'https://xnat-web.example.org';
      // The token endpoint answers a refresh with the refresh token it was sent.
      mocks.fetch.mockImplementation(async (url: string, init?: RequestInit) => {
        if (url !== config.tokenEndpoint) return new Response('', { status: 200 });
        const rt = new URLSearchParams(String(init?.body)).get('refresh_token');
        return new Response(JSON.stringify({ access_token: `AT-${rt}`, refresh_token: rt, expires_in: 300 }), { status: 200 });
      });
      const refreshes = () => mocks.fetch.mock.calls
        .filter(([url]) => url === config.tokenEndpoint)
        .map(([, init]) => Object.fromEntries(['refresh_token', 'resource'].map((k) => [k, new URLSearchParams(String((init as RequestInit).body)).get(k)])));
      const restart = async () => { vi.resetModules(); return import('./sessionManager'); };

      // A second URL for the same XNAT: same issuer, client and API URL. It signs in through the browser.
      mocks.discoverSignIn.mockResolvedValue({ ...config, resource: WEB });
      mocks.authorizeInBrowser.mockResolvedValue({ accessToken: 'AT-web', refreshToken: 'RT-web', expiresIn: 300 });
      await expect((await restart()).browserLogin(WEB, { confirmedProvider: config.issuer })).resolves.toMatchObject({ success: true });
      expect(mocks.authorizeInBrowser).toHaveBeenCalledTimes(2);
      expect(refreshes()).toEqual([]);

      const stored = JSON.parse(readFileSync(path.join(mocks.keychain.userData, 'sign-in-tokens.json'), 'utf8'));
      expect(Object.keys(stored).sort()).toEqual([
        JSON.stringify([config.issuer, config.clientId, config.apiUrl, config.resource]),
        JSON.stringify([config.issuer, config.clientId, config.apiUrl, WEB]),
      ].sort());

      // Each restores its own.
      mocks.discoverSignIn.mockResolvedValue(config);
      await expect((await restart()).browserLogin(config.resource)).resolves.toMatchObject({ success: true });
      mocks.discoverSignIn.mockResolvedValue({ ...config, resource: WEB });
      await expect((await restart()).browserLogin(WEB)).resolves.toMatchObject({ success: true });
      expect(mocks.authorizeInBrowser).toHaveBeenCalledTimes(2);
      expect(refreshes()).toEqual([
        { refresh_token: 'RT1', resource: config.resource },
        { refresh_token: 'RT-web', resource: WEB },
      ]);
    });

    /** The token endpoint answers a refresh with the refresh token it was sent. */
    const echoRefreshTokens = () => mocks.fetch.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url !== config.tokenEndpoint) return new Response('', { status: 200 });
      const rt = new URLSearchParams(String(init?.body)).get('refresh_token');
      return new Response(JSON.stringify({ access_token: `AT-${rt}`, refresh_token: rt, expires_in: 300 }), { status: 200 });
    });
    const refreshTokensSent = () => mocks.fetch.mock.calls
      .filter(([url]) => url === config.tokenEndpoint)
      .map(([, init]) => new URLSearchParams(String((init as RequestInit).body)).get('refresh_token'));
    const restart = async () => { vi.resetModules(); return import('./sessionManager'); };

    it('keeps separate stored sign-ins for an issuer and client ID that split the same text differently', async () => {
      echoRefreshTokens();
      const first = { ...config, issuer: 'https://idp.example.org/realms/r', clientId: 'blue app' };
      const second = { ...config, issuer: 'https://idp.example.org/realms/r blue', clientId: 'app' };
      const signIn = async (c: typeof config, refreshToken: string) => {
        mocks.discoverSignIn.mockResolvedValue(c);
        mocks.authorizeInBrowser.mockResolvedValue({ accessToken: `AT-${refreshToken}`, refreshToken, expiresIn: 300 });
        await expect((await restart()).browserLogin(config.resource, { confirmedProvider: c.issuer })).resolves.toMatchObject({ success: true });
      };

      await signIn(first, 'RT-first');
      await signIn(second, 'RT-second');
      expect(mocks.authorizeInBrowser).toHaveBeenCalledTimes(3); // the first sign-in, then each of these
      expect(refreshTokensSent()).toEqual([]);

      await signIn(first, 'unused');
      await signIn(second, 'unused');
      expect(mocks.authorizeInBrowser).toHaveBeenCalledTimes(3);
      expect(refreshTokensSent()).toEqual(['RT-first', 'RT-second']);
    });

    it('deletes stored sign-ins under an older key format the first time the store is opened', async () => {
      const { readFileSync, writeFileSync } = await import('fs');
      const path = await import('path');
      const file = path.join(mocks.keychain.userData, 'sign-in-tokens.json');
      const encrypted = (token: string) => Buffer.from(`enc:${token}`).toString('base64');
      const current = JSON.stringify([config.issuer, config.clientId, config.apiUrl, config.resource]);
      writeFileSync(file, JSON.stringify({
        [`${config.issuer} ${config.clientId} ${config.apiUrl}`]: encrypted('RT-old'),
        [current]: encrypted('RT-current'),
      }));
      echoRefreshTokens();

      await expect((await restart()).browserLogin(config.resource)).resolves.toMatchObject({ success: true });

      expect(mocks.authorizeInBrowser).toHaveBeenCalledTimes(1); // the first sign-in only
      expect(refreshTokensSent()).toEqual(['RT-current']);
      expect(Object.keys(JSON.parse(readFileSync(file, 'utf8')))).toEqual([current]);
    });

    it('revokes it when XNAT turns the restored sign-in down', async () => {
      mocks.usernameResponses.push(new mocks.XnatAuthError('401 Unauthorized'));
      vi.resetModules();
      const sessionManager = await import('./sessionManager');

      const result = await sessionManager.browserLogin('https://xnat.example.org');

      expect(result).toMatchObject({ success: false, error: 'XNAT did not accept the sign-in.' });
      expect(revoked()).toBe(true);
    });
  });

  it('when a renderer request\'s refresh is refused: disconnects, tells the renderer, and sends that request with no token', async () => {
    vi.resetModules();
    const sessionManager = await import('./sessionManager');
    await sessionManager.browserLogin('https://xnat.example.org');
    const beforeSendHandler = mocks.onBeforeSendHeaders.mock.calls[0][1];
    vi.setSystemTime(Date.now() + 10 * 60 * 1000);
    mocks.fetch.mockResolvedValueOnce(new Response('{"error":"invalid_grant"}', { status: 400 }));

    const cb = vi.fn();
    beforeSendHandler({ url: 'https://xnat-api.example.org/data/files/1.dcm', requestHeaders: { Accept: '*/*' } }, cb);
    await vi.advanceTimersByTimeAsync(0);

    expect(cb).toHaveBeenCalledWith({ requestHeaders: { Accept: '*/*' } });
    expect(sessionManager.isConnected()).toBe(false);
    for (const win of mocks.windows) {
      expect(win.webContents.send).toHaveBeenCalledWith(IPC.XNAT_SESSION_EXPIRED);
    }
  });

  it('disconnects when a scheduled refresh finds the session over', async () => {
    mocks.fetch.mockResolvedValue(new Response('{"error":"invalid_grant"}', { status: 400 }));
    vi.resetModules();
    const sessionManager = await import('./sessionManager');
    await sessionManager.browserLogin('https://xnat.example.org');

    await vi.advanceTimersByTimeAsync(240 * 1000);

    expect(sessionManager.isConnected()).toBe(false);
    for (const win of mocks.windows) {
      expect(win.webContents.send).toHaveBeenCalledWith(IPC.XNAT_SESSION_EXPIRED);
    }
  });
});

describe('withBearerAuth', () => {
  it('sets the token and a non-browser User-Agent, and drops cookies, only for the API origin', async () => {
    const { withBearerAuth } = await import('./sessionManager');
    const api = 'https://xnat-api.example.org';
    const headers = { Accept: '*/*', cookie: 'JSESSIONID=x', 'user-agent': 'Mozilla/5.0' };

    expect(withBearerAuth(`${api}/data/files/a.dcm`, api, headers, 'T')).toEqual({
      Accept: '*/*',
      Authorization: 'Bearer T',
      'User-Agent': 'XNATWorkstation/test',
    });
    for (const other of [
      'https://xnat-api.example.org.attacker.example/data',
      'https://xnat-api.example.org:8443/data',
      'http://xnat-api.example.org/data',
      'https://xnat.example.org/data',
      'https://xnat-api.example.org@attacker.example/data',
    ]) {
      expect(withBearerAuth(other, api, headers, 'T')).toBe(headers);
    }
  });
});
