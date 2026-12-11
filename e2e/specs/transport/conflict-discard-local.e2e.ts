/**
 * H7 "Discard local — reload server version". A save conflict (someone else saved the
 * container's scan) is resolved by throwing the local edits away and loading what the
 * server now holds, back into the viewport that showed it, under the same name.
 *
 * Driven through the real affordance: the row's ⚠ conflict badge → the ConflictDialog →
 * its "Discard local" button. Two XNAT seams are replaced, as in the other transport
 * specs:
 *   • the save side by the in-memory mock (`installMockXnatTransport`), which detects
 *     the conflict exactly as production does (version tokens);
 *   • the download side by `installFakeXnatScanApi`, which serves the scan's file.
 * The server's new version B is the seg-multilabel SEG with its last segment dropped,
 * so it differs from the version A the container was loaded from: a reload that reused
 * the app's cached copy of A, or did nothing at all, still shows five members.
 */
import fs from 'node:fs';
import dcmjs from 'dcmjs';
import { test, expect } from '../../fixtures/electron-app';
import type { Page } from '@playwright/test';
import { ensureFixture, enterLocalViewer, loadLocalDicom } from '../../helpers/local-fixture';

interface E2EHooks {
  getSegmentationCount: () => number;
  getSegmentationIdByLabel: (label: string) => string | null;
  clearAllContainers: () => void;
  getPanelImageIds: (panelId: string) => string[];
  primeScanImageIds: (sessionId: string, scanId: string, imageIds: string[]) => void;
  setAutoLoadAnnotations: (enabled: boolean) => void;
  installFakeXnatScanApi: (config: { sessionId: string; scans: unknown[]; filesByScanId: Record<string, string> }) => void;
  setFakeXnatScanFile: (scanId: string, base64: string) => void;
  restoreXnatScanApi: () => void;
  installMockXnatTransport: (opts?: { autosave?: boolean }) => void;
  injectTransportConflict: () => void;
  flushContainerSave: (id: string) => Promise<void>;
  getTransportEntry: (id: string) => { phase: string; errorKind?: string; versionToken?: string } | null;
  getContainerSaveState: (id: string) => { dirty: boolean; inFlight: boolean };
  getPaintedVoxelCount: () => number;
  activateSegmentation: (panelId: string, segmentationId: string, segmentIndex?: number) => void;
  setActiveUnifiedTool: (toolName: string) => void;
  setUnifiedBrushSize: (size: number) => void;
}
interface AppHooks {
  loadFromXnatScan: (
    sessionId: string,
    scanId: string,
    scan: Record<string, unknown>,
    context: { projectId: string; subjectId: string; sessionLabel: string },
  ) => Promise<void>;
}
type Win = { __XNAT_E2E__: E2EHooks; __XNAT_E2E_APP__: AppHooks };

const SESSION = 'XNAT_CONFLICT_SESSION';
const SOURCE_SCAN_ID = '1';
const SEG_SCAN_ID = '3001';
const CONTEXT = { projectId: 'PRJ', subjectId: 'SUBJ', sessionLabel: 'CONFLICT' };

const hook = <T,>(page: Page, fn: keyof E2EHooks, ...args: unknown[]): Promise<T> =>
  page.evaluate(
    ([name, a]) => ((window as unknown as Win).__XNAT_E2E__[name as keyof E2EHooks] as unknown as (...fnArgs: unknown[]) => unknown)(...(a as unknown[])),
    [fn, args] as const,
  ) as Promise<T>;

const clickScan = (page: Page, scan: Record<string, unknown>, scanId: string) =>
  page.evaluate(
    ([sessionId, id, s, ctx]) =>
      (window as unknown as Win).__XNAT_E2E_APP__.loadFromXnatScan(
        sessionId as string,
        id as string,
        s as Record<string, unknown>,
        ctx as { projectId: string; subjectId: string; sessionLabel: string },
      ),
    [SESSION, scanId, scan, CONTEXT] as const,
  );

// dcmjs ships no types for its reader; the generator (generate.cjs) uses the same API.
const dcm = (dcmjs as unknown as { data: Record<string, any> }).data;

function bitsSet(bytes: Uint8Array, nBits: number): number {
  let n = 0;
  for (let i = 0; i < nBits; i++) if (bytes[i >> 3] & (1 << (i & 7))) n++;
  return n;
}

/**
 * The SEG with its last segment (and that segment's frame) removed — "version B", as if
 * another client had deleted a member and saved. Returns the file and its painted voxels.
 */
function dropLastSegment(file: Buffer): { base64: string; voxels: number; members: number; voxelsBefore: number } {
  const ab = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  const parsed = dcm.DicomMessage.readFile(ab);
  const ds = dcm.DicomMetaDictionary.naturalizeDataset(parsed.dict);
  const meta = dcm.DicomMetaDictionary.naturalizeDataset(parsed.meta);
  const frames = Number(ds.NumberOfFrames);
  const bitsPerFrame = Number(ds.Rows) * Number(ds.Columns);
  expect(bitsPerFrame % 8, 'frames must be byte-aligned to slice them').toBe(0);
  const pixels = new Uint8Array(Array.isArray(ds.PixelData) ? ds.PixelData[0] : ds.PixelData);
  const keepBytes = ((frames - 1) * bitsPerFrame) / 8;

  ds.NumberOfFrames = frames - 1;
  ds.PixelData = [pixels.slice(0, keepBytes).buffer];
  ds.SegmentSequence = ds.SegmentSequence.slice(0, -1);
  ds.PerFrameFunctionalGroupsSequence = ds.PerFrameFunctionalGroupsSequence.slice(0, -1);
  ds.SOPInstanceUID = dcm.DicomMetaDictionary.uid();
  meta.MediaStorageSOPInstanceUID = ds.SOPInstanceUID;

  const out = new dcm.DicomDict(dcm.DicomMetaDictionary.denaturalizeDataset(meta));
  out.dict = dcm.DicomMetaDictionary.denaturalizeDataset(ds);
  return {
    base64: Buffer.from(out.write()).toString('base64'),
    voxels: bitsSet(pixels, (frames - 1) * bitsPerFrame),
    voxelsBefore: bitsSet(pixels, frames * bitsPerFrame),
    members: frames - 1,
  };
}

async function brush(page: Page) {
  const box = await page.locator('[data-testid="unified-viewport-element:panel_0"] canvas').boundingBox();
  expect(box).not.toBeNull();
  const cx = box!.x + box!.width / 2;
  const cy = box!.y + box!.height / 2;
  await page.mouse.move(cx - 30, cy - 30);
  await page.mouse.down();
  await page.mouse.move(cx + 30, cy + 30, { steps: 6 });
  await page.mouse.up();
}

test.afterEach(async ({ page }) => {
  await hook(page, 'restoreXnatScanApi');
  await hook(page, 'clearAllContainers');
});

test('Discard local throws the local edits away and reloads the server version into the same viewport', async ({ page }) => {
  const files = ensureFixture('seg-multilabel');
  const segFile = files.find((f) => f.endsWith('seg.dcm'))!;
  const sourceFiles = files.filter((f) => f !== segFile);
  const versionA = fs.readFileSync(segFile);
  const versionB = dropLastSegment(versionA);

  await enterLocalViewer(page);
  await loadLocalDicom(page, sourceFiles);
  await hook(page, 'clearAllContainers');
  const panelImageIds = await hook<string[]>(page, 'getPanelImageIds', 'panel_0');
  await hook(page, 'primeScanImageIds', SESSION, SOURCE_SCAN_ID, panelImageIds);

  const sourceScan = { id: SOURCE_SCAN_ID, type: 'CT', modality: 'CT', seriesDescription: 'CT source', frames: sourceFiles.length };
  const segScan = { id: SEG_SCAN_ID, type: 'SEG', modality: 'SEG', xsiType: 'xnat:segScanData', seriesDescription: 'Stored segmentation', frames: 1 };
  await hook(page, 'installFakeXnatScanApi', {
    sessionId: SESSION,
    scans: [sourceScan, segScan],
    filesByScanId: { [SEG_SCAN_ID]: versionA.toString('base64') },
  });
  await hook(page, 'setAutoLoadAnnotations', true);

  // Version A loads from "XNAT" with the source scan.
  await clickScan(page, sourceScan, SOURCE_SCAN_ID);
  await expect.poll(() => hook<number>(page, 'getSegmentationCount'), { timeout: 30_000 }).toBe(1);
  const panel = page.locator('[data-testid="annotations-side-panel"]');
  await expect(panel).toBeVisible({ timeout: 15_000 });
  const row = panel.locator('[data-testid^="container-row-"]').first();
  await expect(row).toBeVisible({ timeout: 15_000 });
  const segId = (await row.getAttribute('data-testid'))!.replace('container-row-', '');
  const label = (await panel.getByTestId(`container-name-${segId}`).innerText()).trim();
  await expect(row.getByTestId('member-count')).toHaveText('5');
  await expect.poll(() => hook<number>(page, 'getPaintedVoxelCount'), { timeout: 10_000 }).toBe(versionB.voxelsBefore);

  // Save once through the mock transport → the container now has a server version.
  await hook(page, 'installMockXnatTransport', { autosave: true });
  await hook(page, 'flushContainerSave', segId);
  await expect.poll(async () => (await hook<{ phase: string } | null>(page, 'getTransportEntry', segId))?.phase, { timeout: 10_000 }).toBe('idle');

  // Someone else saves version B to the same scan.
  await hook(page, 'setFakeXnatScanFile', SEG_SCAN_ID, versionB.base64);
  await hook(page, 'injectTransportConflict');

  // A local edit, then the save conflicts.
  // A stored SEG arrives locked: unlock the first member, then paint on it.
  const firstMember = panel.locator('[data-testid^="member-row-"]').first();
  await firstMember.click();
  await firstMember.getByRole('button', { name: 'Toggle lock' }).click();
  await hook(page, 'setUnifiedBrushSize', 25);
  await hook(page, 'setActiveUnifiedTool', 'Brush');
  await brush(page);
  await expect.poll(() => hook<number>(page, 'getPaintedVoxelCount'), { timeout: 10_000 }).toBeGreaterThan(versionB.voxelsBefore);
  await hook(page, 'flushContainerSave', segId);
  await expect.poll(async () => (await hook<{ errorKind?: string } | null>(page, 'getTransportEntry', segId))?.errorKind, { timeout: 10_000 }).toBe('conflict');

  // The row's ⚠ opens the resolver.
  const badge = panel.getByTestId('conflict-badge');
  await expect(badge).toBeVisible({ timeout: 10_000 });
  await badge.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Version conflict')).toBeVisible();
  // Not built yet → not offered.
  await expect(dialog.getByRole('button', { name: /Inspect differences/ })).toHaveCount(0);

  await dialog.getByRole('button', { name: /Discard local/ }).click();

  // The dialog closes, and the container shows version B: four members, B's voxels, the same name.
  await expect(page.getByText('Version conflict')).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(() => hook<number>(page, 'getSegmentationCount'), { timeout: 30_000 }).toBe(1);
  const newRow = panel.locator('[data-testid^="container-row-"]').first();
  await expect(newRow.getByTestId('member-count')).toHaveText(String(versionB.members), { timeout: 30_000 });
  await expect.poll(() => hook<number>(page, 'getPaintedVoxelCount'), { timeout: 10_000 }).toBe(versionB.voxels);
  const newId = (await newRow.getAttribute('data-testid'))!.replace('container-row-', '');
  await page.screenshot({ path: 'test-results/conflict-discard-local.png' });
  await expect(panel.getByTestId(`container-name-${newId}`)).toHaveText(label);

  // Still on the viewport that showed it, with no conflict or unsaved marker.
  await expect(panel.getByTestId('conflict-badge')).toHaveCount(0);
  await expect(panel.getByTestId('error-dot')).toHaveCount(0);
  await expect(newRow.getByTestId('dirty-dot')).toHaveCount(0);
  expect((await hook<{ dirty: boolean }>(page, 'getContainerSaveState', newId)).dirty).toBe(false);
  const entry = await hook<{ phase: string; errorKind?: string; versionToken?: string } | null>(page, 'getTransportEntry', newId);
  expect(entry?.errorKind).toBeUndefined();
  // It is based on the server's version now: the next save is an ordinary overwrite.
  expect(entry?.versionToken).toBe(`${SESSION}/${SEG_SCAN_ID}:v2`);
  await brush(page);
  await hook(page, 'flushContainerSave', newId);
  await expect.poll(async () => (await hook<{ phase: string; errorKind?: string } | null>(page, 'getTransportEntry', newId))?.phase, { timeout: 10_000 }).toBe('idle');
  expect((await hook<{ errorKind?: string } | null>(page, 'getTransportEntry', newId))?.errorKind).toBeUndefined();
});
