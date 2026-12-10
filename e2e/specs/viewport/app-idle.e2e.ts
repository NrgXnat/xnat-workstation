/**
 * The readiness signal itself (e2e/helpers/idle.ts, src/renderer/lib/e2e/pendingWork.ts).
 *
 * Specs replace fixed pauses with `waitForIdle`, so it must (1) see work the app has queued — a
 * signal that always reads "idle" would make every wait a no-op — and (2) settle once that work
 * is done, in this (hidden, possibly software-rendered) window, where animation frames must run.
 */
import { test, expect } from '../../fixtures/electron-app';
import { loadFixture } from '../../helpers/local-fixture';
import { waitForIdle, pendingWork } from '../../helpers/idle';

type Win = { __XNAT_E2E__: { getPendingWork: () => string[] } };

test('the app reports scrolling as pending work, then goes idle', async ({ page }) => {
  await loadFixture(page, 'ct-axial-300', 'panel_0');
  await waitForIdle(page);
  expect(await pendingWork(page), 'idle after the load').toEqual([]);

  // Scroll several slices and read the pending work in the same task, before any frame runs.
  const during = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="unified-viewport-element:panel_0"]')!;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < 5; i++) {
      el.dispatchEvent(new WheelEvent('wheel', { deltaY: 100, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true, cancelable: true }));
    }
    return (window as unknown as Win).__XNAT_E2E__.getPendingWork();
  });
  expect(during.length, `scrolling must show as pending (got: ${JSON.stringify(during)})`).toBeGreaterThan(0);

  await waitForIdle(page);
  expect(await pendingWork(page), 'idle again once the new slice is on screen').toEqual([]);
});
