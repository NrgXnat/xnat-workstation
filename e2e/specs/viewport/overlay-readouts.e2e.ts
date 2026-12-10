/**
 * P1.9 / B1 — the info overlay renders live readouts from a real load (flag on).
 *
 * Drives the REAL path: load ct-axial-300 → useViewport state-sync reads the
 * viewport (readViewportState, volume branch) → stores → ViewportOverlay renders.
 * Asserts the slice counter shows the correct TOTAL (16 — the volume's slice
 * count, read from the reformatted axis, not a stale/garbage value) and that
 * W/L + zoom readouts appear. No store shortcuts.
 */
import { test, expect } from '../../fixtures/electron-app';
import type { Page } from '@playwright/test';
import { ensureFixture, enterLocalViewer, loadFixture } from '../../helpers/local-fixture';

test('viewport overlay shows live slice counter + W/L + zoom on load (flag on)', async ({ page }: { page: Page }) => {
  await enterLocalViewer(page);

  const files = ensureFixture('ct-axial-300');
  await page.locator('[data-testid="local-import-input"]').setInputFiles(files);
  await expect(page.locator('[data-testid="unified-viewport-element:panel_0"] canvas'))
    .toBeVisible({ timeout: 30_000 });

  // Overlay mounted.
  await expect(page.locator('[data-testid="viewport-overlay:panel_0"]')).toBeVisible();

  // Slice counter shows "N / 16" — total is the volume slice count (ct-axial-300
  // is a 16-slice CT). A stale/garbage total (the "257/21" class of bug) would
  // not match "/ 16". (Default overlay prefs place imageIndex in the bottom-left.)
  await expect
    .poll(
      async () => (await page.locator('[data-testid="overlay-field-imageIndex:panel_0"]').textContent())?.trim() ?? '',
      { timeout: 20_000 },
    )
    .toMatch(/^\d+ \/ 16$/);

  // W/L + zoom readouts render in their configured corners.
  await expect(page.locator('[data-testid="overlay-field-windowLevel:panel_0"]')).toContainText('W:');
  await expect(page.locator('[data-testid="overlay-field-zoom:panel_0"]')).toContainText('Zoom:');

  // Metadata corners populate from the volume's source metadata (the empty-corners
  // bug: a volume viewport's getCurrentImageId() was null, so no metadata flowed;
  // the fix reads the series-level metadata from the volume's source imageIds[0]).
  // ct-axial-300's series description is "CT AXIAL 300 (sphere phantom)".
  await expect
    .poll(
      async () => (await page.locator('[data-testid="overlay-field-seriesDescription:panel_0"]').textContent())?.trim() ?? '',
      { timeout: 20_000 },
    )
    .toContain('CT AXIAL 300');

  // Orientation edge-markers (default prefs: on). Axial ⇒ A (top) / P (bottom) /
  // R (left) / L (right) — the standard radiological convention.
  await expect(page.locator('[data-testid="orientation-marker-top:panel_0"]')).toHaveText('A');
  await expect(page.locator('[data-testid="orientation-marker-bottom:panel_0"]')).toHaveText('P');
  await expect(page.locator('[data-testid="orientation-marker-left:panel_0"]')).toHaveText('R');
  await expect(page.locator('[data-testid="orientation-marker-right:panel_0"]')).toHaveText('L');

  // Scale ruler (default prefs: on). Derived from the camera's true scale → a round
  // mm/cm label (e.g. "5 cm"). Proves the scale wiring produces a valid bar.
  await expect
    .poll(
      async () => (await page.locator('[data-testid="ruler-h-label:panel_0"]').textContent())?.trim() ?? '',
      { timeout: 20_000 },
    )
    .toMatch(/^\d+(\.\d+)?\s*(mm|cm)$/);
});

/** The overlay's "Loc: N mm" readout as a number (NaN when absent). */
async function overlayLoc(page: Page): Promise<number> {
  const field = page.locator('[data-testid="overlay-field-sliceLocation:panel_0"]');
  if ((await field.count()) === 0) return NaN;
  const m = /^Loc:\s*(-?\d+(?:\.\d+)?)\s*mm$/.exec(((await field.textContent()) ?? '').trim());
  return m ? Number(m[1]) : NaN;
}

/** The DICOM Tags panel's Slice Location (0020,1041) for the image on screen. */
async function tagsSliceLocation(page: Page): Promise<number> {
  const row = page.getByRole('complementary', { name: 'DICOM tags' }).locator('[data-tag="(0020,1041)"]');
  if ((await row.count()) === 0) return NaN;
  const m = /(-?\d+(?:\.\d+)?)\s*$/.exec(((await row.textContent()) ?? '').trim());
  return m ? Number(m[1]) : NaN;
}

test('Loc follows the slice on screen and matches the Tags panel; a reformatted plane shows its own position', async ({ page }: { page: Page }) => {
  // The overlay read Slice Location from source image 0 on every slice of a volume
  // viewport (readViewportState returned imageIds[0]), so "Loc:" never changed while
  // the DICOM Tags panel showed the real per-slice value. Drives the real affordances:
  // keyboard slice stepping, the toolbar Tags button + its search field, the
  // orientation dropdown.
  await loadFixture(page, 'ct-axial-300');
  await page.getByRole('button', { name: 'Tags' }).click();
  await page.getByPlaceholder('Search tags...').fill('Slice Location');
  // Typing in the search field holds the keyboard; hand it back to the viewport.
  const viewport = page.locator('[data-testid="unified-viewport-element:panel_0"]');
  await viewport.click({ position: { x: 5, y: 5 } });

  await expect.poll(() => tagsSliceLocation(page), { timeout: 20_000 }).not.toBeNaN();
  const first = await tagsSliceLocation(page);
  await expect.poll(() => overlayLoc(page), { timeout: 10_000 }).toBeCloseTo(first, 1);

  // Read both together, until they settle: the Tags panel can show an intermediate
  // slice of the three steps for a moment, so a value captured the instant it first
  // moves may be one the overlay has already left.
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await expect
    .poll(
      async () => {
        const tags = await tagsSliceLocation(page);
        const loc = await overlayLoc(page);
        return { moved: Math.abs(tags - first) > 0.05, agree: Math.abs(tags - loc) < 0.05, tags, loc };
      },
      { timeout: 10_000, message: 'the overlay Loc should match the Tags panel on the new slice' },
    )
    .toMatchObject({ moved: true, agree: true });

  // Sagittal reformat of the axial acquisition: Loc is the plane's own position
  // (never the source image's tag), and it moves when the plane does.
  const select = page.locator('[data-testid="orientation-select:panel_0"]');
  await select.selectOption('SAGITTAL');
  await expect(select).toHaveValue('SAGITTAL');
  await viewport.click({ position: { x: 5, y: 5 } });
  await expect.poll(() => overlayLoc(page), { timeout: 10_000 }).not.toBeNaN();
  const sagA = await overlayLoc(page);
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
  await expect.poll(() => overlayLoc(page), { timeout: 10_000 }).not.toBeCloseTo(sagA, 1);
});
