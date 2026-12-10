/**
 * A Measurement is shown on the viewports displaying the scan it was drawn on, so opening
 * that scan in ANOTHER viewport takes nothing away and must not prompt (GH #75's rule,
 * proposal §4.2).
 *
 * Measured before the fix: the same CT in panel_0 with an unsaved Segmentation, Structure
 * and Measurement; loading the same series into panel_1 prompted — for the Measurement
 * only. The leave guard assumed a Measurement container is shown on whichever viewport is
 * being loaded into, because it is not a Cornerstone segmentation and reports no
 * attachment.
 */
import { test, expect } from '../../fixtures/electron-app';
import type { Page } from '@playwright/test';
import { enterLocalViewer, ensureFixture, loadLocalDicom } from '../../helpers/local-fixture';

type Win = { __XNAT_E2E__: { resetUnifiedSegmentations: () => void; clearAllAnnotations: () => void; getMeasurementCount: () => number } };

async function openPanel(page: Page) {
  const panel = page.locator('[data-testid="annotations-side-panel"]');
  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Show segmentation panel' }).click();
  await expect(panel).toBeVisible({ timeout: 15_000 });
  return panel;
}

const canvas = (page: Page, pid: string) => page.locator(`[data-testid="unified-viewport-element:${pid}"] canvas`);

test('opening the same scan in a second viewport does not prompt for its unsaved Measurement', async ({ page }) => {
  await enterLocalViewer(page);
  await page.evaluate(() => {
    const e2e = (window as unknown as Win).__XNAT_E2E__;
    e2e.resetUnifiedSegmentations();
    e2e.clearAllAnnotations();
  });
  const files = ensureFixture('ct-axial-300');
  await loadLocalDicom(page, files, 'panel_0');

  const panel = await openPanel(page);
  await panel.getByRole('button', { name: 'New Measurement (SR)' }).click();
  await expect(panel.locator('[data-testid^="container-row-"]')).toHaveCount(1, { timeout: 15_000 });

  // Draw a Length (the Measurement's default tool) — unsaved work on panel_0.
  const box = (await canvas(page, 'panel_0').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.4);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.55, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getMeasurementCount()), { timeout: 10_000 })
    .toBeGreaterThan(0);
  await expect(panel.locator('[data-testid="dirty-dot"]')).toHaveCount(1, { timeout: 10_000 });

  // A second viewport, and the SAME series into it.
  await page.getByRole('button', { name: 'Viewport layout', exact: true }).click();
  await page.getByRole('button', { name: '1 x 2', exact: true }).click();
  await page.locator('[data-testid="unified-viewport:panel_1"]').waitFor({ state: 'attached', timeout: 20_000 });
  await page.locator('[data-testid="unified-viewport:panel_1"]').click({ position: { x: 20, y: 20 } });
  await page.locator('[data-testid="local-import-input"]').setInputFiles([]);
  await page.locator('[data-testid="local-import-input"]').setInputFiles(files);

  await page.waitForTimeout(1500);
  await expect(
    page.locator('[data-testid="leave-unsaved-dialog"]'),
    'the Measurement stays shown on panel_0 — nothing is leaving',
  ).toHaveCount(0);
  await expect(canvas(page, 'panel_1')).toBeVisible({ timeout: 30_000 });
  expect(
    await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getMeasurementCount()),
    'and the measurement is still there',
  ).toBeGreaterThan(0);
  await expect(panel.locator('[data-testid^="container-row-"]'), 'listed on the viewport showing its scan').toHaveCount(1);
});
