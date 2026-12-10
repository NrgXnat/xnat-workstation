/**
 * In MPR the layout button names the MPR layout, and Tab / Shift+Tab cycle its viewports.
 *
 * The button read viewerStore.layout ("1x1") and viewport cycling read viewerStore's
 * layoutConfig (one panel), while MPR is set on the unified layout store only — so in MPR
 * the button claimed "1x1" and Tab did nothing. Entering MPR uses the e2e preset hook
 * (the browser's Shift-click needs a server); everything asserted is the real button text
 * and real key presses.
 */
import { test, expect } from '../../fixtures/electron-app';
import type { Page } from '@playwright/test';
import { ensureFixture, enterLocalViewer } from '../../helpers/local-fixture';

interface E2EHooks {
  setLayoutPreset: (preset: 'single' | 'mpr-2x2') => void;
  getActiveViewportId: () => string | null;
}
type Win = { __XNAT_E2E__: E2EHooks };

const activeViewport = (page: Page) => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getActiveViewportId());

test('MPR: the layout button reads "MPR", no grid preset is highlighted, and Tab / Shift+Tab cycle the MPR viewports', async ({ page }) => {
  await enterLocalViewer(page);
  await page.locator('[data-testid="local-import-input"]').setInputFiles(ensureFixture('ct-axial-300'));
  await expect(page.locator('[data-testid="unified-viewport-element:panel_0"] canvas')).toBeVisible({ timeout: 30_000 });

  const layoutButton = page.getByRole('button', { name: 'Viewport layout', exact: true });
  await expect(layoutButton).toContainText('1x1');

  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.setLayoutPreset('mpr-2x2'));
  for (const pid of ['panel_0', 'panel_1', 'panel_2', 'panel_3']) {
    await expect(page.locator(`[data-testid="unified-viewport:${pid}"]`)).toHaveCount(1, { timeout: 30_000 });
  }

  await expect(layoutButton).toContainText('MPR');
  await expect(layoutButton).not.toContainText('1x1');

  // The dropdown highlights no grid preset: MPR is none of them.
  await layoutButton.click();
  for (const name of ['1 x 1', '1 x 2', '2 x 1', '2 x 2']) {
    await expect(page.getByRole('button', { name, exact: true })).toHaveAttribute('aria-pressed', 'false');
  }
  await layoutButton.click(); // close it again

  // Tab cycles the four MPR viewports clockwise (TL → TR → BR → BL); Shift+Tab goes back.
  await expect.poll(() => activeViewport(page), { timeout: 10_000 }).toBe('panel_0');
  await page.keyboard.press('Tab');
  await expect.poll(() => activeViewport(page), { timeout: 5_000 }).toBe('panel_1');
  await expect(page.locator('[data-testid="unified-viewport:panel_1"]')).toHaveAttribute('data-active', 'true');
  await page.keyboard.press('Tab');
  await expect.poll(() => activeViewport(page), { timeout: 5_000 }).toBe('panel_3');
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => activeViewport(page), { timeout: 5_000 }).toBe('panel_1');
});
