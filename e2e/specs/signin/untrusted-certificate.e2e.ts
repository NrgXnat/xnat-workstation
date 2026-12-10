/**
 * Signing in to a server whose HTTPS certificate is not trusted (manual script C2-07).
 *
 * The server is a local https server with a self-signed certificate made for the test, so
 * Chromium refuses it (ERR_CERT_AUTHORITY_INVALID) exactly as it would a real server's. The
 * sign-in is refused; what this checks is that the user is told why in words, not with a raw
 * network error code alone.
 */
import { execFileSync } from 'child_process';
import fs from 'fs';
import https from 'https';
import os from 'os';
import path from 'path';
import type { AddressInfo } from 'net';
import { test, expect } from '../../fixtures/electron-app';

let server: https.Server | undefined;
let SERVER = '';
let certDir = '';

test.beforeAll(async () => {
  certDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xnat-e2e-cert-'));
  const key = path.join(certDir, 'key.pem');
  const cert = path.join(certDir, 'cert.pem');
  execFileSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2',
    '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost',
    '-keyout', key, '-out', cert,
  ], { stdio: 'ignore' });
  server = https.createServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (_req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' }).end('<p>XNAT login</p>');
  });
  await new Promise<void>((resolve) => server!.listen(0, '127.0.0.1', resolve));
  SERVER = `https://localhost:${(server.address() as AddressInfo).port}`;
});

test.afterAll(() => {
  server?.close();
  if (certDir) fs.rmSync(certDir, { recursive: true, force: true });
});

test('a server with an untrusted certificate: sign-in is refused, and the message says why in words', async ({ page }) => {
  await expect(page.getByTestId('login-form')).toBeVisible();
  await page.locator('#serverUrl').fill(SERVER);
  await page.getByTestId('login-submit').click();

  const error = page.getByTestId('login-error');
  await expect(error).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: test.info().outputPath('untrusted-certificate.png') });
  const text = (await error.textContent()) ?? '';
  expect(text).toContain(`Could not connect securely to ${new URL(SERVER).host}`);
  expect(text).toContain('certificate');
  expect(text).toContain('XNAT administrator');
  // The code stays, for whoever has to fix the server, but not as the whole message.
  expect(text).toContain('ERR_CERT_AUTHORITY_INVALID');
  expect(text).not.toContain('Failed to load login page');
  // Nothing was signed in, and the user can try again.
  await expect(page.getByTestId('login-form')).toBeVisible();
  await expect(page.getByTestId('login-submit')).toBeEnabled();
});
