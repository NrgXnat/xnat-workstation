/**
 * Browser sign-in through an identity provider on another domain (docs/authentication.md,
 * "Confirming the identity provider"), offline, on the login screen.
 *
 * A stand-in XNAT on http://localhost:<port> publishes the RFC 9728 document naming a stand-in
 * provider on http://127.0.0.1:<port> — two hosts with no registrable domain in common.
 * Everything after typing the URL is the real
 * path: main's discovery and check, the IPC result, the renderer's dialog, the retry. The system
 * browser is replaced in main by recording the URL it would open.
 *
 * NOT covered: completing a sign-in (needs an XNAT that accepts the token; unit-tested in
 * src/main/xnat/sessionManager.test.ts).
 */
import http from 'http';
import type { AddressInfo } from 'net';
import type { ElectronApplication, Page } from '@playwright/test';
import { test, expect } from '../../fixtures/electron-app';

let xnat: http.Server;
let idp: http.Server;
let SERVER = '';
let ISSUER = '';
const served: string[] = [];

function listen(server: http.Server): Promise<number> {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve((server.address() as AddressInfo).port)));
}

function json(res: http.ServerResponse, body: unknown): void {
  res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
}

test.beforeAll(async () => {
  idp = http.createServer((req, res) => {
    served.push(`idp ${req.url}`);
    if (req.url === '/.well-known/openid-configuration') {
      json(res, {
        issuer: ISSUER,
        authorization_endpoint: `${ISSUER}/auth`,
        token_endpoint: `${ISSUER}/token`,
        code_challenge_methods_supported: ['S256'],
        authorization_response_iss_parameter_supported: true,
      });
    } else res.writeHead(404).end();
  });
  xnat = http.createServer((req, res) => {
    served.push(`xnat ${req.url}`);
    if (req.url === '/.well-known/oauth-protected-resource') {
      json(res, { resource: SERVER, authorization_servers: [ISSUER], xnat_clients: { default: { client_id: 'xnat-tools' } } });
    } else res.writeHead(404).end();
  });
  ISSUER = `http://127.0.0.1:${await listen(idp)}`;
  SERVER = `http://localhost:${await listen(xnat)}`;
});

test.afterAll(() => {
  xnat?.close();
  idp?.close();
});

/** Record, instead of opening, what main would open in the system browser. */
async function replaceSystemBrowser(electronApp: ElectronApplication): Promise<void> {
  await electronApp.evaluate(({ shell }) => {
    const g = globalThis as unknown as { __opened?: string[] };
    g.__opened = [];
    shell.openExternal = async (url: string) => { g.__opened!.push(url); };
  });
}

function opened(electronApp: ElectronApplication): Promise<string[]> {
  return electronApp.evaluate(() => (globalThis as unknown as { __opened?: string[] }).__opened ?? []);
}

async function signIn(page: Page): Promise<void> {
  await expect(page.getByTestId('login-form')).toBeVisible();
  await page.locator('#serverUrl').fill(SERVER);
  await page.getByTestId('login-submit').click();
}

const host = (url: string) => new URL(url).host;

test.describe('sign-in through a provider on another domain', () => {
  test('asks first, naming the server and the provider; Cancel opens nothing and shows no error', async ({ electronApp, page }) => {
    await replaceSystemBrowser(electronApp);
    await signIn(page);

    const dialog = page.getByRole('dialog', { name: `Sign in to ${host(SERVER)} through ${host(ISSUER)}?` });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(`${host(SERVER)} signs in through ${host(ISSUER)}, which is not part of its own domain`);
    // Discovery ran (the provider was named), so the question really came from main's check.
    expect(served).toContain('idp /.well-known/openid-configuration');
    await page.screenshot({ path: test.info().outputPath('provider-dialog.png') });

    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByTestId('login-error')).toHaveCount(0);
    await expect(page.getByTestId('login-submit')).toBeEnabled();
    expect(await opened(electronApp)).toEqual([]);
  });

  test('Sign in goes to that provider; a sign-in that does not complete is not remembered', async ({ electronApp, page }) => {
    await replaceSystemBrowser(electronApp);
    await signIn(page);
    await page.getByRole('dialog', { name: `Sign in to ${host(SERVER)} through ${host(ISSUER)}?` })
      .getByRole('button', { name: 'Sign in' }).click();

    await expect(page.getByTestId('login-browser-wait')).toContainText(`Sign in at ${host(ISSUER)}`);
    await expect.poll(() => opened(electronApp)).toHaveLength(1);
    expect((await opened(electronApp))[0]).toMatch(new RegExp(`^${ISSUER}/auth\\?`));
    await page.getByTestId('login-cancel').click();
    await expect(page.getByTestId('login-browser-wait')).toHaveCount(0);

    // The pairing is kept only once a sign-in succeeds (unit-tested in sessionManager.test.ts).
    await signIn(page);
    await expect(page.getByRole('dialog', { name: `Sign in to ${host(SERVER)} through ${host(ISSUER)}?` })).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(await opened(electronApp)).toHaveLength(1);
  });
});
