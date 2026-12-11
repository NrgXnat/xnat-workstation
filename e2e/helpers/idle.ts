/**
 * Wait until the app has finished what it is doing — the E2E readiness signal.
 *
 * Use this instead of a fixed pause (`page.waitForTimeout`) after an action whose effect is
 * asynchronous: a stroke, a load, an operation, a save. The app reports what is still pending
 * (src/renderer/lib/e2e/pendingWork.ts: queued renders, image and volume loads, compute jobs,
 * saves), and this resolves once nothing has been pending for a few frames in a row. A pause is a
 * guess sized on one machine; on CI's software-rendered runners the guesses ran short.
 *
 * On timeout it fails with the list of what never finished, which is the bug to look at.
 */
import { expect, type Page } from '@playwright/test';

type Win = {
  __XNAT_E2E__: {
    waitForIdle: (opts?: { timeoutMs?: number; quietFrames?: number }) => Promise<{ idle: boolean; pending: string[]; ms: number }>;
    getPendingWork: () => string[];
  };
};

export async function waitForIdle(page: Page, opts: { timeoutMs?: number; quietFrames?: number } = {}): Promise<void> {
  const r = await page.evaluate((o) => (window as unknown as Win).__XNAT_E2E__.waitForIdle(o), opts);
  expect(r.idle, `the app did not go idle within ${r.ms} ms; still pending: ${r.pending.join('; ')}`).toBe(true);
}

/** What the app is still doing (empty when idle) — for a spec that asserts on it. */
export function pendingWork(page: Page): Promise<string[]> {
  return page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getPendingWork());
}
