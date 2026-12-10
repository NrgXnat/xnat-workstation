/**
 * A modal dialog owns the keyboard (CLAUDE.md "Viewport outlines": modal dialogs are
 * keyboard surfaces of their own).
 *
 * The hotkey service listens on window in the CAPTURE phase and binds Escape to W/L, so it
 * took Esc before Settings' own listener could see it — Esc did not close the dialog — and
 * single-letter shortcuts (I = invert) acted on the image hidden behind the modal. Drives
 * the real Settings button and real key presses; reads the live overlay invert field.
 */
import { test, expect } from '../../fixtures/electron-app';
import type { Page } from '@playwright/test';
import { ensureFixture, enterLocalViewer } from '../../helpers/local-fixture';

const invertField = (page: Page) => page.locator('[data-testid="overlay-field-invert:panel_0"]');

test('with Settings open, shortcuts do not reach the image and Escape closes the dialog', async ({ page }) => {
  await enterLocalViewer(page);
  await page.locator('[data-testid="local-import-input"]').setInputFiles(ensureFixture('ct-axial-300'));
  await expect(page.locator('[data-testid="unified-viewport-element:panel_0"] canvas')).toBeVisible({ timeout: 30_000 });
  await expect(invertField(page)).toHaveText('Invert: Off');

  await page.getByRole('button', { name: 'Open settings', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  await expect(dialog).toBeVisible();

  // I is Invert. Behind an open modal it must do nothing.
  await page.keyboard.press('i');
  // Give a stray shortcut time to land before asserting it did not.
  await page.waitForTimeout(500);
  await expect(invertField(page)).toHaveText('Invert: Off');

  // Escape belongs to the dialog: it closes.
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0, { timeout: 5_000 });

  // And with the modal gone the shortcut works again (so the check above was not vacuous).
  await page.keyboard.press('i');
  await expect(invertField(page)).toHaveText('Invert: On', { timeout: 5_000 });
});
