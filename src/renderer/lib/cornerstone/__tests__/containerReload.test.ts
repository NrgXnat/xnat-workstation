/**
 * H7 discard-local reload (containerReload + discardLocalAndReload): what the server
 * holds NOW is loaded — never a cached earlier download — and a failure leaves the local
 * container untouched. The rendering half is the E2E transport/conflict-discard-local.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  loadSeg: vi.fn(),
  loadRt: vi.fn(),
  removeSegmentation: vi.fn(),
  viewportIds: vi.fn(() => ['panel_0']),
  forgetContainerSave: vi.fn(),
  addToViewport: vi.fn(async () => {}),
}));

vi.mock('../../segmentation/segmentationManagerSingleton', () => ({
  segmentationManager: {
    loadSegFromArrayBuffer: mocks.loadSeg,
    loadRtStructFromArrayBuffer: mocks.loadRt,
    removeSegmentation: mocks.removeSegmentation,
  },
}));
vi.mock('../segmentationService', () => ({
  segmentationService: {
    getPreferredDicomType: () => 'SEG',
    getViewportIdsForSegmentation: mocks.viewportIds,
    forgetContainerSave: mocks.forgetContainerSave,
    addToViewport: mocks.addToViewport,
    ensureContourRepresentation: vi.fn(async () => {}),
  },
}));
vi.mock('../annotationService', () => ({ annotationService: {} }));

import { reloadContainerFromServer } from '../containerReload';
import { discardLocalAndReload } from '../xnatAutosaveWiring';
import { downloadDerivedScanFile, setXnatScanApi } from '../../xnat/scanApi';
import { useSegmentationStore } from '../../../stores/segmentationStore';
import { useViewerStore } from '../../../stores/viewerStore';
import { useTransportStore } from '../../../stores/transportStore';
import type { TransportSaver } from '../transportSaver';

const text = (buffer: ArrayBuffer) => new TextDecoder().decode(buffer);
let serverFile = 'A';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.viewportIds.mockReturnValue(['panel_0']);
  mocks.loadSeg.mockResolvedValue({ segmentationId: 'seg_new', firstNonZeroReferencedImageId: null });
  serverFile = 'A';
  setXnatScanApi({
    getScans: async () => [],
    downloadScanFile: async () => ({ ok: true, data: new TextEncoder().encode(serverFile) }),
  });
  useSegmentationStore.setState({
    segmentations: [{ segmentationId: 'seg_old', label: 'Liver' } as never],
    activeSegmentationId: 'seg_old',
    xnatOriginMap: { seg_old: { scanId: '3001', sourceScanId: '1', projectId: 'P', sessionId: 'S' } },
  });
  useViewerStore.setState({
    activeViewportId: 'panel_0',
    panelImageIdsMap: { panel_0: ['img1', 'img2'] },
    panelScanMap: { panel_0: '1' },
  } as never);
  useTransportStore.getState().reset();
});

describe('reloadContainerFromServer', () => {
  it('loads what the server holds now, not an earlier cached download, under the same label', async () => {
    await downloadDerivedScanFile('S', '3001'); // the scan click's download, cached
    serverFile = 'B'; // someone else saved

    const out = await reloadContainerFromServer('seg_old', { sessionId: 'S', scanId: '3001' });

    expect(mocks.loadSeg).toHaveBeenCalledTimes(1);
    const [panel, bytes, imageIds, opts] = mocks.loadSeg.mock.calls[0];
    expect(panel).toBe('panel_0');
    expect(text(bytes)).toBe('B');
    expect(imageIds).toEqual(['img1', 'img2']);
    expect(opts).toMatchObject({ label: 'Liver', cleanOnlyLoaded: true });
    expect(mocks.removeSegmentation).toHaveBeenCalledWith('seg_old');
    expect(out).toMatchObject({ containerId: 'seg_new', kind: 'SEG', viewportIds: ['panel_0'] });
    expect(useSegmentationStore.getState().xnatOriginMap.seg_new).toEqual({
      scanId: '3001', sourceScanId: '1', projectId: 'P', sessionId: 'S',
    });
    expect(useSegmentationStore.getState().activeSegmentationId).toBe('seg_new');
    expect(mocks.forgetContainerSave).toHaveBeenCalledWith('seg_old');
  });

  it('shows the reloaded container on every viewport that showed the local one', async () => {
    mocks.viewportIds.mockReturnValue(['panel_1', 'panel_0']);
    await reloadContainerFromServer('seg_old', { sessionId: 'S', scanId: '3001' });
    expect(mocks.loadSeg.mock.calls[0][0]).toBe('panel_0'); // the active one first
    expect(mocks.addToViewport).toHaveBeenCalledWith('panel_1', 'seg_new');
  });

  it('a failed download keeps the local container and says why', async () => {
    setXnatScanApi({ getScans: async () => [], downloadScanFile: async () => ({ ok: false, error: 'HTTP 503' }) });
    await expect(reloadContainerFromServer('seg_old', { sessionId: 'S', scanId: '3001' }))
      .rejects.toThrow(/Could not download the server version \(scan 3001\): HTTP 503/);
    expect(mocks.loadSeg).not.toHaveBeenCalled();
    expect(mocks.removeSegmentation).not.toHaveBeenCalled();
    expect(mocks.forgetContainerSave).not.toHaveBeenCalled();
  });

  it('a failed load keeps the local container and says why', async () => {
    mocks.loadSeg.mockRejectedValue(new Error('geometry mismatch'));
    await expect(reloadContainerFromServer('seg_old', { sessionId: 'S', scanId: '3001' }))
      .rejects.toThrow(/Could not load the server version \(scan 3001\): geometry mismatch/);
    expect(mocks.removeSegmentation).not.toHaveBeenCalled();
    expect(useSegmentationStore.getState().xnatOriginMap.seg_old).toBeDefined();
  });

  it('refuses a container no viewport shows', async () => {
    mocks.viewportIds.mockReturnValue([]);
    await expect(reloadContainerFromServer('seg_old', { sessionId: 'S', scanId: '3001' })).rejects.toThrow(/not shown in any viewport/);
    expect(mocks.removeSegmentation).not.toHaveBeenCalled();
  });
});

describe('discardLocalAndReload', () => {
  const saver = (target: { sessionId: string; scanId: string } | null) => ({
    targetOf: vi.fn(() => target),
    adoptReloaded: vi.fn(),
  }) as unknown as TransportSaver & { adoptReloaded: ReturnType<typeof vi.fn> };

  it('reloads from the scan the transport saves to and bases the new container on the server version', async () => {
    useTransportStore.getState().setError('seg_old', 'SEG', 'conflict', 'stale', 'S/3009:v2');
    const s = saver({ sessionId: 'S', scanId: '3009' });
    const getVersion = vi.fn(async () => 'S/3009:v2');

    const newId = await discardLocalAndReload(s, 'seg_old', getVersion);

    expect(newId).toBe('seg_new');
    expect(getVersion).toHaveBeenCalledWith({ sessionId: 'S', scanId: '3009' });
    expect(s.adoptReloaded).toHaveBeenCalledWith('seg_old', 'seg_new', { sessionId: 'S', scanId: '3009' }, 'S/3009:v2');
    const entries = useTransportStore.getState().entries;
    expect(entries.seg_old).toBeUndefined();
    expect(entries.seg_new).toMatchObject({ phase: 'idle', versionToken: 'S/3009:v2' });
    expect(entries.seg_new.errorKind).toBeUndefined();
  });

  it('falls back to the scan the container was loaded from', async () => {
    const s = saver(null);
    await discardLocalAndReload(s, 'seg_old', async () => 'v');
    expect(s.adoptReloaded).toHaveBeenCalledWith('seg_old', 'seg_new', { sessionId: 'S', scanId: '3001' }, 'v');
  });

  it('a container that was never saved has no server version to reload', async () => {
    useSegmentationStore.setState({ xnatOriginMap: {} });
    await expect(discardLocalAndReload(saver(null), 'seg_old', async () => null)).rejects.toThrow(/no server version/);
    expect(mocks.loadSeg).not.toHaveBeenCalled();
  });

  it('a failed reload leaves the conflict in place', async () => {
    useTransportStore.getState().setError('seg_old', 'SEG', 'conflict', 'stale', 'v2');
    mocks.loadSeg.mockRejectedValue(new Error('bad file'));
    const s = saver({ sessionId: 'S', scanId: '3001' });
    await expect(discardLocalAndReload(s, 'seg_old', async () => 'v2')).rejects.toThrow(/bad file/);
    expect(s.adoptReloaded).not.toHaveBeenCalled();
    expect(useTransportStore.getState().entries.seg_old?.errorKind).toBe('conflict');
  });
});
