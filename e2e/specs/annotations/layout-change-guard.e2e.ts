/**
 * Changing the layout is a leave like any other (proposal §4.2): when it closes the only
 * viewport showing a container with unsaved edits, Save · Discard · Cancel gates it.
 *
 * Measured before the fix: a dirty Segmentation on panel_1 (scan B) with panel_0 on scan
 * A — pressing "1" closed panel_1 with no prompt. The work stayed loaded, rendering
 * nowhere, and the NEXT scan load prompted about it instead.
 *
 * The other half of the rule matters as much: a container still shown on a remaining
 * viewport is not leaving. MPR → 1×1 of the same scan must not prompt — and the viewports
 * that closed must stop being counted as showing it (the "↗ N" pill stayed at "↗ 2" after
 * the MPR planes were gone, because a destroyed viewport kept its segmentation
 * representations in Cornerstone).
 */
import { test, expect } from '../../fixtures/electron-app';
import type { Page } from '@playwright/test';
import { enterLocalViewer, ensureFixture, loadLocalDicom } from '../../helpers/local-fixture';

type Win = { __XNAT_E2E__: {
  resetUnifiedSegmentations: () => void;
  setLayoutPreset: (p: string) => void;
  getSegmentationCount: () => number;
  getSegmentationViewportIds: (id: string) => string[];
  getPaintedVoxelCount: () => number;
}; };

async function openPanel(page: Page) {
  const panel = page.locator('[data-testid="annotations-side-panel"]');
  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Show segmentation panel' }).click();
  await expect(panel).toBeVisible({ timeout: 15_000 });
  return panel;
}

const viewport = (page: Page, pid: string) => page.locator(`[data-testid="unified-viewport:${pid}"]`);
const canvas = (page: Page, pid: string) => page.locator(`[data-testid="unified-viewport-element:${pid}"] canvas`);
const layoutButton = (page: Page) => page.getByRole('button', { name: 'Viewport layout', exact: true });
const segCount = (page: Page) => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getSegmentationCount());

async function chooseLayout(page: Page, name: string) {
  await layoutButton(page).click();
  await page.getByRole('button', { name, exact: true }).click();
}

async function brushStroke(page: Page, pid: string) {
  const box = (await canvas(page, pid).boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const d = Math.min(box.width, box.height) * 0.12;
  await page.mouse.move(cx - d, cy);
  await page.mouse.down();
  await page.mouse.move(cx, cy, { steps: 4 });
  await page.mouse.move(cx + d, cy + d, { steps: 4 });
  await page.mouse.up();
}

test('closing the only viewport showing unsaved work prompts; Cancel keeps the layout, Discard closes it', async ({ page }) => {
  await enterLocalViewer(page);
  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.resetUnifiedSegmentations());
  // Scan A in panel_0, scan B in panel_1 — the real Import path + Layout dropdown.
  await loadLocalDicom(page, ensureFixture('ct-axial-300'), 'panel_0');
  await chooseLayout(page, '1 x 2');
  await viewport(page, 'panel_1').waitFor({ state: 'attached', timeout: 20_000 });
  await viewport(page, 'panel_1').click({ position: { x: 20, y: 20 } });
  await loadLocalDicom(page, ensureFixture('ct-axial-anatomy'), 'panel_1');

  // An unsaved Segmentation on panel_1 (scan B).
  const panel = await openPanel(page);
  await panel.getByRole('button', { name: 'New Segmentation (SEG)' }).click();
  await expect(panel.locator('[data-testid^="member-row-"]').first()).toBeVisible({ timeout: 15_000 });
  await brushStroke(page, 'panel_1');
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getPaintedVoxelCount()), { timeout: 15_000 })
    .toBeGreaterThan(0);
  await expect(panel.locator('[data-testid="dirty-dot"]')).toHaveCount(1, { timeout: 10_000 });

  // "1" — a 1×1 layout closes panel_1, the only viewport showing the Segmentation.
  await page.keyboard.press('1');
  await expect(
    page.locator('[data-testid="leave-unsaved-dialog"]'),
    'closing the only viewport showing unsaved work must prompt first',
  ).toBeVisible({ timeout: 10_000 });

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.locator('[data-testid="leave-unsaved-dialog"]')).toHaveCount(0);
  await expect(layoutButton(page), 'Cancel must keep the old layout').toHaveAttribute('title', /1x2/);
  await expect(canvas(page, 'panel_1'), 'and the viewport that would have closed').toBeVisible();
  expect(await segCount(page), 'and the work').toBe(1);

  // Again, and Discard: the layout changes and the orphan is unloaded.
  // Keyboard back on the viewport (a click on the image; the corner holds the orientation
  // dropdown, which would take the keystroke).
  await canvas(page, 'panel_1').click();
  await page.keyboard.press('1');
  await expect(page.locator('[data-testid="leave-unsaved-dialog"]')).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(layoutButton(page)).toHaveAttribute('title', /1x1/, { timeout: 10_000 });
  await expect(viewport(page, 'panel_1')).toHaveCount(0);
  await expect.poll(() => segCount(page), { timeout: 10_000 }).toBe(0);
});

test('MPR → 1×1 of the same scan does not prompt, and the closed planes stop counting as showing it', async ({ page }) => {
  await enterLocalViewer(page);
  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.resetUnifiedSegmentations());
  await loadLocalDicom(page, ensureFixture('ct-axial-300'), 'panel_0');
  const panel = await openPanel(page);
  await panel.getByRole('button', { name: 'New Segmentation (SEG)' }).click();
  const row = panel.locator('[data-testid^="container-row-"]').first();
  await expect(row).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('Escape'); // end the naming capture; keep the default name
  const containerId = (await row.getAttribute('data-testid'))!.replace('container-row-', '');

  // The MPR planes all show the scan, so the container is on each of them.
  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.setLayoutPreset('mpr-2x2'));
  for (const pid of ['panel_1', 'panel_2']) await expect(canvas(page, pid)).toBeVisible({ timeout: 30_000 });
  await expect(panel.getByTestId('cross-panel-pill'), 'on three planes: "also on 2 other viewports"').toHaveText(/2/, { timeout: 15_000 });

  // Back to a single viewport of the same scan, through the real Layout dropdown.
  await chooseLayout(page, '1 x 1');
  await expect(viewport(page, 'panel_1')).toHaveCount(0, { timeout: 10_000 });
  await page.waitForTimeout(800);
  await expect(
    page.locator('[data-testid="leave-unsaved-dialog"]'),
    'the container is still shown on panel_0 — nothing is leaving, so no prompt',
  ).toHaveCount(0);
  expect(await segCount(page)).toBe(1);
  // The pill is hidden on a dirty row, so a detach that marked the container dirty would
  // make the pill check below pass for the wrong reason. Closing a viewport is not an edit.
  await expect(panel.locator('[data-testid="dirty-dot"]'), 'closing viewports is not an edit').toHaveCount(0);

  expect(
    await page.evaluate((id) => (window as unknown as Win).__XNAT_E2E__.getSegmentationViewportIds(id), containerId),
    'a closed viewport must not still count as showing the container',
  ).toEqual(['panel_0']);
  await expect(
    panel.getByTestId('cross-panel-pill'),
    'the "↗ N" pill must go when the other planes close',
  ).toHaveCount(0, { timeout: 5_000 });
});
