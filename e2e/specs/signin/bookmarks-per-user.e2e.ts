/**
 * Bookmarks and recent sessions belong to the user who made them, not to everyone who signs
 * in to the same server on this computer (manual script C2-10).
 *
 * A small stand-in for XNAT answers the test harness's direct sign-in for two users, alice and
 * bob, and lists one project. Everything after sign-in is the real path: the XNAT browser's Pin
 * button, the toolbar's bookmarks button, and Disconnect.
 */
import http from 'http';
import type { AddressInfo } from 'net';
import type { Page } from '@playwright/test';
import { test, expect } from '../../fixtures/electron-app';

let xnat: http.Server | undefined;
let SERVER = '';

/** JSESSIONID → user, as XNAT keeps it. */
const sessions = new Map<string, string>();

function userOf(req: http.IncomingMessage): string | undefined {
  const id = /JSESSIONID=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
  return id ? sessions.get(id) : undefined;
}

test.beforeAll(async () => {
  xnat = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://stub');
    const json = (body: unknown) => res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
    if (req.method === 'POST' && url.pathname === '/data/JSESSION') {
      const [user] = Buffer.from((req.headers.authorization ?? '').replace(/^Basic /, ''), 'base64').toString().split(':');
      const id = `sess-${user}-${sessions.size}`;
      sessions.set(id, user);
      res.writeHead(200, { 'Content-Type': 'text/plain', 'Set-Cookie': `JSESSIONID=${id}; Path=/; HttpOnly` }).end(id);
    } else if (url.pathname === '/data/JSESSION') {
      res.writeHead(userOf(req) ? 200 : 401, { 'Content-Type': 'text/plain' }).end(userOf(req) ? 'ok' : '');
    } else if (url.pathname === '/xapi/users/username') {
      const user = userOf(req);
      res.writeHead(user ? 200 : 401, { 'Content-Type': 'text/plain' }).end(user ?? '');
    } else if (url.pathname.startsWith('/xapi/users/')) {
      json({ username: userOf(req), firstName: userOf(req), lastName: 'Tester' });
    } else if (url.pathname === '/data/projects') {
      json({ ResultSet: { Result: [{ ID: 'SHARED', name: 'Shared project', subjects: '0', experiments: '0' }] } });
    } else if (url.pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html' }).end("<script>var csrfToken = 'csrf';</script>");
    } else if (req.method === 'DELETE') {
      res.writeHead(200).end();
    } else {
      json({ ResultSet: { Result: [] } });
    }
  });
  await new Promise<void>((resolve) => xnat!.listen(0, '127.0.0.1', resolve));
  SERVER = `http://127.0.0.1:${(xnat.address() as AddressInfo).port}`;
});

test.afterAll(() => xnat?.close());

async function signInAs(page: Page, user: string): Promise<void> {
  const result = await page.evaluate(
    ({ url, user }) => (window as any).electronAPI.e2e.directLogin(url, user, 'password'),
    { url: SERVER, user },
  );
  expect(result.success, `sign-in as ${user}: ${result.error}`).toBe(true);
  // The connection store picks the session up at start-up.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('login-form')).toBeHidden({ timeout: 30_000 });
  await expect(page.getByText(user, { exact: true }).first()).toBeVisible();
}

async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Disconnect from XNAT' }).click();
  await expect(page.getByTestId('login-form')).toBeVisible();
}

/** The toolbar's bookmarks button; its tooltip says whether it has anything to show. */
const bookmarks = (page: Page) => page.getByRole('button', { name: 'Favorites', exact: true });

test('a bookmark made by one user is not shown to another user of the same server', async ({ page }) => {
  await expect(page.getByTestId('login-form')).toBeVisible();

  await signInAs(page, 'alice');
  await expect(bookmarks(page)).toHaveAttribute('title', 'No pinned or recent items');
  const row = page.getByTestId('xnat-browser-list').getByText('Shared project');
  await row.hover();
  await page.getByTestId('xnat-browser-list').getByRole('button', { name: 'Pin', exact: true }).first().click();
  await expect(bookmarks(page)).toHaveAttribute('title', 'Favorites — pinned & recent');
  await signOut(page);

  await signInAs(page, 'bob');
  await expect(bookmarks(page)).toHaveAttribute('title', 'No pinned or recent items');
  await page.screenshot({ path: test.info().outputPath('bob-bookmarks.png') });
  await signOut(page);

  await signInAs(page, 'alice');
  await expect(bookmarks(page)).toHaveAttribute('title', 'Favorites — pinned & recent');
});
