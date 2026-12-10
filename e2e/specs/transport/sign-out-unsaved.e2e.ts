/**
 * Signing out with unsaved annotations asks Save Draft · Discard · Cancel, and Cancel
 * (or Esc, or a click beside the dialog) keeps the user signed in with the work where it
 * was. The question used to offer only Save Draft and Discard — Esc and the backdrop
 * meant Discard — so there was no way to change one's mind and stay.
 *
 * Driven through the real affordance: the header's "Disconnect from XNAT" button.
 */
import { test, expect } from '../../fixtures/electron-app';
import type { Page } from '@playwright/test';
import { loadFixture } from '../../helpers/local-fixture';

interface E2EHooks {
  setActiveUnifiedTool: (toolName: string) => void;
  setUnifiedBrushSize: (size: number) => void;
  getDirtyFlag: () => boolean;
  getSegmentationCount: () => number;
  resetUnifiedSegmentations: () => void;
}
type Win = { __XNAT_E2E__: E2EHooks };

async function brush(page: Page) {
  const box = await page.locator('[data-testid="unified-viewport-element:panel_0"] canvas').boundingBox();
  expect(box).not.toBeNull();
  const cx = box!.x + box!.width / 2;
  const cy = box!.y + box!.height / 2;
  await page.mouse.move(cx - 20, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 20, cy + 20, { steps: 4 });
  await page.mouse.up();
}

test.afterEach(async ({ page }) => {
  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.resetUnifiedSegmentations());
});

test('Disconnect with unsaved annotations: Cancel, Esc and the backdrop keep you signed in', async ({ page }) => {
  await loadFixture(page, 'ct-axial-300', 'panel_0');
  await page.getByRole('button', { name: 'Show segmentation panel' }).click();
  const panel = page.locator('[data-testid="annotations-side-panel"]');
  await expect(panel).toBeVisible({ timeout: 15_000 });
  await panel.getByRole('button', { name: 'New Segmentation (SEG)' }).click();
  await expect(panel.locator('[data-testid^="container-row-"]')).toHaveCount(1, { timeout: 10_000 });
  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.setUnifiedBrushSize(25));
  await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.setActiveUnifiedTool('Brush'));
  await brush(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getDirtyFlag()), { timeout: 10_000 }).toBe(true);

  const disconnect = page.getByRole('button', { name: 'Disconnect from XNAT' });
  const question = page.getByRole('dialog', { name: 'Unsaved Annotations' });

  // Cancel button.
  await disconnect.click();
  await expect(question).toBeVisible();
  await expect(question).toHaveAttribute('aria-modal', 'true');
  await expect(page.getByRole('button', { name: 'Save Draft' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Discard' })).toBeVisible();
  const cancel = page.getByRole('button', { name: 'Cancel' });
  await expect(cancel).toBeFocused();
  await page.screenshot({ path: 'test-results/sign-out-unsaved-question.png' });
  await cancel.click();
  await expect(question).toHaveCount(0);

  // Esc.
  await disconnect.click();
  await expect(question).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(question).toHaveCount(0);

  // The backdrop.
  await disconnect.click();
  await expect(question).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).click({ position: { x: 5, y: 5 } });
  await expect(question).toHaveCount(0);

  // Still signed in, no follow-up question, and the unsaved work is still there.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(disconnect).toBeVisible();
  await expect(panel.locator('[data-testid^="container-row-"]')).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getDirtyFlag())).toBe(true);
});
