/**
 * The container row's × asks first when it would throw away unsaved work.
 *
 * Measured before the fix: × removed a painted, never-saved Segmentation at once, with no
 * dialog — and removing a container clears its undo history, so Ctrl+Z could not bring
 * it back. A clean container (nothing to lose) still deletes immediately.
 */
import { test, expect } from '../../fixtures/electron-app';
import type { Page } from '@playwright/test';
import { loadFixture } from '../../helpers/local-fixture';

type Win = { __XNAT_E2E__: { resetUnifiedSegmentations: () => void; getPaintedVoxelCount: () => number; getSegmentationCount: () => number } };

async function openPanel(page: Page) {
  const panel = page.locator('[data-testid="annotations-side-panel"]');
  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Show segmentation panel' }).click();
  await expect(panel).toBeVisible({ timeout: 15_000 });
  return panel;
}

const segCount = (page: Page) => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getSegmentationCount());

test('× on a container with unsaved changes asks before deleting; Cancel keeps it', async ({ page }) => {
  await loadFixture(page, 'ct-axial-300', 'panel_0');
  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.resetUnifiedSegmentations());
  const panel = await openPanel(page);

  await panel.getByRole('button', { name: 'New Segmentation (SEG)' }).click();
  const row = panel.locator('[data-testid^="container-row-"]').first();
  await expect(row).toBeVisible({ timeout: 15_000 });
  const box = (await page.locator('[data-testid="unified-viewport-element:panel_0"] canvas').boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.55, { steps: 6 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getPaintedVoxelCount()), { timeout: 15_000 })
    .toBeGreaterThan(0);
  await expect(row.locator('[data-testid="dirty-dot"]')).toBeVisible({ timeout: 10_000 });
  const label = (await row.locator('[data-testid^="container-name-"]').getAttribute('title'))!;

  await row.getByRole('button', { name: 'Delete container' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog, 'deleting unsaved work must ask first').toBeVisible({ timeout: 5_000 });
  await expect(dialog).toContainText(`Delete "${label}"?`);
  await expect(dialog).toContainText(/unsaved changes will be lost/i);
  await expect(dialog).toContainText(/can.t be undone/i);

  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await segCount(page), 'Cancel keeps the container').toBe(1);

  await row.getByRole('button', { name: 'Delete container' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect.poll(() => segCount(page), { timeout: 10_000 }).toBe(0);
  await expect(panel.locator('[data-testid^="container-row-"]')).toHaveCount(0);
});

test('× on a container with nothing unsaved deletes at once', async ({ page }) => {
  await loadFixture(page, 'ct-axial-300', 'panel_0');
  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.resetUnifiedSegmentations());
  const panel = await openPanel(page);

  await panel.getByRole('button', { name: 'New Segmentation (SEG)' }).click();
  const row = panel.locator('[data-testid^="container-row-"]').first();
  await expect(row).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('Escape');
  await expect(row.locator('[data-testid="dirty-dot"]'), 'precondition: nothing painted, nothing unsaved').toHaveCount(0);

  await row.getByRole('button', { name: 'Delete container' }).click();
  await expect.poll(() => segCount(page), { timeout: 10_000 }).toBe(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
