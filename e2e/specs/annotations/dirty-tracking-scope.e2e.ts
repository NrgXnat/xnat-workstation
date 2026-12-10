/**
 * An edit marks unsaved only the container it changed.
 *
 * Measured before the fix, with a Segmentation, a Structure and a Measurement all saved:
 *
 *  - one brush stroke on the Segmentation also marked the Structure and the Measurement
 *    unsaved. Painting modifies the image volume; Cornerstone then invalidates every
 *    annotation in that frame of reference, the Length re-computes its statistics
 *    (ANNOTATION_MODIFIED, change type StatsUpdated) and each contour re-renders and relays
 *    SEGMENTATION_DATA_MODIFIED for its Structure. Both were taken as edits.
 *  - drawing a Length also marked the Structure, because the contour path marked whichever
 *    container was active rather than the one the annotation belongs to.
 *
 * Every step drives the real affordances: the panel's create buttons, the toolbox, mouse
 * strokes on the canvas, and Save all in the unsaved-review dialog.
 */
import { test, expect } from '../../fixtures/electron-app';
import type { Locator, Page } from '@playwright/test';
import { loadFixture } from '../../helpers/local-fixture';
import { clickTool } from '../../helpers/toolbox';

type Win = { __XNAT_E2E__: {
  clearAllContainers: () => void;
  installMockXnatTransport: () => void;
  setXnatAutosaveEnabled: (enabled: boolean) => void;
  getPaintedVoxelCount: () => number;
  getMeasurementCount: () => number;
} };

const cleanSlate = (page: Page) => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.clearAllContainers());
test.beforeEach(({ page }) => cleanSlate(page));
test.afterEach(({ page }) => cleanSlate(page));

async function openPanel(page: Page): Promise<Locator> {
  const panel = page.locator('[data-testid="annotations-side-panel"]');
  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Show segmentation panel' }).click();
  await expect(panel).toBeVisible({ timeout: 15_000 });
  return panel;
}

const canvasBox = async (page: Page) =>
  (await page.locator('[data-testid="unified-viewport-element:panel_0"] canvas').boundingBox())!;

/** The id of the container row that appeared since `before`. */
async function newRowId(panel: Locator, before: string[]): Promise<string> {
  let id = '';
  await expect
    .poll(async () => {
      const ids = await rowIds(panel);
      id = ids.find((x) => !before.includes(x)) ?? '';
      return id;
    }, { timeout: 15_000 })
    .not.toBe('');
  return id;
}

const rowIds = async (panel: Locator) =>
  (await panel.locator('[data-testid^="container-row-"]').evaluateAll((els) =>
    els.map((e) => e.getAttribute('data-testid')!.slice('container-row-'.length))));

/** Which of the given containers show the unsaved dot. */
const unsaved = async (panel: Locator, ids: Record<string, string>) => {
  const out: string[] = [];
  for (const [name, id] of Object.entries(ids)) {
    if ((await panel.locator(`[data-testid="container-row-${id}"] [data-testid="dirty-dot"]`).count()) > 0) out.push(name);
  }
  return out;
};

async function buildAndSaveThree(page: Page, panel: Locator): Promise<Record<string, string>> {
  // Saves go to a stand-in for XNAT, by Save all only. Autosave (on with the stand-in) would
  // save each container 3 s after its edit: on a slow runner before the marks below are
  // checked, and in the tests after it, it could clear a wrong mark before it is seen.
  await page.evaluate(() => {
    const e2e = (window as unknown as Win).__XNAT_E2E__;
    e2e.installMockXnatTransport();
    e2e.setXnatAutosaveEnabled(false);
  });
  const box = await canvasBox(page);

  // Segmentation, painted with a brush.
  let before = await rowIds(panel);
  await panel.getByRole('button', { name: 'New Segmentation (SEG)' }).click();
  const seg = await newRowId(panel, before);
  await page.keyboard.press('Escape');
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.55, { steps: 6 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getPaintedVoxelCount()), { timeout: 15_000 })
    .toBeGreaterThan(0);

  // Structure, with one closed freehand contour away from the paint.
  before = await rowIds(panel);
  await panel.getByRole('button', { name: 'New Structure (RTSTRUCT)' }).click();
  const structure = await newRowId(panel, before);
  await page.keyboard.press('Escape');
  const cx = box.x + box.width * 0.3;
  const cy = box.y + box.height * 0.3;
  const r = Math.min(box.width, box.height) * 0.08;
  await page.mouse.move(cx + r, cy);
  await page.mouse.down();
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * 1.5 * Math.PI;
    await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a), { steps: 2 });
  }
  await page.mouse.up();
  await expect(panel.locator(`[data-testid="container-row-${structure}"] [data-testid="dirty-dot"]`)).toBeVisible({ timeout: 10_000 });

  // Measurement, with one Length.
  before = await rowIds(panel);
  await panel.getByRole('button', { name: 'New Measurement (SR)' }).click();
  const measurement = await newRowId(panel, before);
  await page.keyboard.press('Escape');
  await clickTool(panel, 'Length');
  await drawLength(page, 0.62);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getMeasurementCount()), { timeout: 15_000 })
    .toBe(1);

  const ids = { seg, structure, measurement };
  await expect.poll(() => unsaved(panel, ids), { timeout: 10_000 }).toEqual(['seg', 'structure', 'measurement']);

  // Save all three.
  await panel.locator('[data-testid="unsaved-indicator"]').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Save all' }).click();
  await expect(dialog.getByText(/All annotations saved/)).toBeVisible({ timeout: 15_000 });
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect.poll(() => unsaved(panel, ids), { timeout: 10_000 }).toEqual([]);
  return ids;
}

async function drawLength(page: Page, yFrac: number) {
  const box = await canvasBox(page);
  const y = box.y + box.height * yFrac;
  await page.mouse.move(box.x + box.width * 0.35, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, y, { steps: 6 });
  await page.mouse.up();
}

test('a brush stroke on a Segmentation leaves a saved Structure and Measurement saved', async ({ page }) => {
  await loadFixture(page, 'ct-axial-300', 'panel_0');
  const panel = await openPanel(page);
  const ids = await buildAndSaveThree(page, panel);

  await panel.getByTestId(`container-activate-${ids.seg}`).click();
  await clickTool(panel, 'Brush');
  const box = await canvasBox(page);
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.6);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.58, box.y + box.height * 0.64, { steps: 6 });
  await page.mouse.up();

  await expect.poll(() => unsaved(panel, ids), { timeout: 10_000 }).toEqual(['seg']);
  // Let any late re-render or statistics pass arrive, then check again.
  await page.waitForTimeout(1500);
  expect(await unsaved(panel, ids), 'only the painted Segmentation is unsaved').toEqual(['seg']);
});

test('drawing a Length marks only its Measurement, not the Structure drawn before it', async ({ page }) => {
  await loadFixture(page, 'ct-axial-300', 'panel_0');
  const panel = await openPanel(page);
  const ids = await buildAndSaveThree(page, panel);

  // The Structure is the active container; then add a Length to the Measurement.
  await panel.getByTestId(`container-activate-${ids.structure}`).click();
  await panel.getByTestId(`container-activate-${ids.measurement}`).click();
  await clickTool(panel, 'Length');
  await drawLength(page, 0.75);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as Win).__XNAT_E2E__.getMeasurementCount()), { timeout: 15_000 })
    .toBe(2);

  await expect.poll(() => unsaved(panel, ids), { timeout: 10_000 }).toEqual(['measurement']);
  await page.waitForTimeout(1500);
  expect(await unsaved(panel, ids), 'only the Measurement is unsaved').toEqual(['measurement']);
});

test('editing a saved Structure still marks it unsaved', async ({ page }) => {
  await loadFixture(page, 'ct-axial-300', 'panel_0');
  const panel = await openPanel(page);
  const ids = await buildAndSaveThree(page, panel);

  await panel.getByTestId(`container-activate-${ids.structure}`).click();
  await clickTool(panel, 'Freehand');
  const box = await canvasBox(page);
  const cx = box.x + box.width * 0.7;
  const cy = box.y + box.height * 0.3;
  const r = Math.min(box.width, box.height) * 0.06;
  await page.mouse.move(cx + r, cy);
  await page.mouse.down();
  for (let i = 1; i <= 24; i++) {
    const a = (i / 24) * 1.5 * Math.PI;
    await page.mouse.move(cx + r * Math.cos(a), cy + r * Math.sin(a), { steps: 2 });
  }
  await page.mouse.up();

  await expect.poll(() => unsaved(panel, ids), { timeout: 10_000 }).toEqual(['structure']);
});
