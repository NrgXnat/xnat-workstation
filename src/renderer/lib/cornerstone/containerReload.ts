/**
 * containerReload — replace a container's local content with what XNAT holds for it
 * (H7 "Discard local — reload server version").
 *
 * The server's file is downloaded FIRST, with the cached copy forgotten so a stale
 * download is never reused, and loaded back into the viewport(s) that show the
 * container, under the same label and XNAT origin. Only once the server version is
 * loaded is the local container removed: a failed download or load throws and leaves
 * the local work exactly as it was.
 *
 * The scan-click paths in App.tsx do more (resolve the source series, load it into a
 * panel, index the session's derived scans); none of that applies here — the container
 * is already showing on its source images, so those images are reused.
 */
import { annotation as csAnnotation } from '@cornerstonejs/tools';
import { useSegmentationStore } from '../../stores/segmentationStore';
import { useSegmentationManagerStore } from '../../stores/segmentationManagerStore';
import { useViewerStore } from '../../stores/viewerStore';
import { useAnnotationStore } from '../../stores/annotationStore';
import { useTransportStore } from '../../stores/transportStore';
import { segmentationManager } from '../segmentation/segmentationManagerSingleton';
import { segmentationService } from './segmentationService';
import { annotationService } from './annotationService';
import { downloadDerivedScanFile, forgetDerivedScanFile } from '../xnat/scanApi';
import type { ContainerKind } from '@shared/types/annotation';

export interface ReloadTarget {
  sessionId: string;
  /** The container's own XNAT scan (the SEG / RTSTRUCT / SR scan it saves to). */
  scanId: string;
}

export interface ReloadedContainer {
  /** The id of the container now holding the server version (a reload creates a new one). */
  containerId: string;
  kind: ContainerKind;
  /** The viewports it was loaded back into. */
  viewportIds: string[];
}

const kindOf = (id: string): ContainerKind =>
  id.startsWith('sr:') ? 'SR' : segmentationService.getPreferredDicomType(id);

/** The XNAT scan a container saves to, from its recorded origin. */
export function originTargetOf(containerId: string): ReloadTarget | null {
  const origin = useSegmentationStore.getState().xnatOriginMap[containerId];
  if (origin?.scanId && origin.sessionId) return { sessionId: origin.sessionId, scanId: origin.scanId };
  const sr = useAnnotationStore.getState().srContainers.find((c) => c.id === containerId);
  if (sr?.xnatScanId && sr.sessionId) return { sessionId: sr.sessionId, scanId: sr.xnatScanId };
  return null;
}

/** Order viewports so the active one (when it shows the container) is loaded first. */
function primaryFirst(viewportIds: string[]): string[] {
  const active = useViewerStore.getState().activeViewportId;
  return active && viewportIds.includes(active)
    ? [active, ...viewportIds.filter((v) => v !== active)]
    : viewportIds;
}

/** An SR container's measurement UIDs (mirrors the save path's affiliation grouping). */
function srMemberUids(containerId: string): string[] {
  const { annotations, srContainers, srAffiliation } = useAnnotationStore.getState();
  const createdIds = new Set((srContainers ?? []).map((c) => c.id));
  const aff = srAffiliation ?? {};
  return annotations
    .filter((a) =>
      createdIds.has(containerId)
        ? aff[a.annotationUID] === containerId
        : !aff[a.annotationUID] || !createdIds.has(aff[a.annotationUID]))
    .map((a) => a.annotationUID);
}

/** Viewports showing any image an SR container's measurements are drawn on. */
function srViewportIds(memberUids: string[]): string[] {
  const imageIds = new Set<string>();
  for (const uid of memberUids) {
    const ref = (csAnnotation.state.getAnnotation(uid) as { metadata?: { referencedImageId?: string } } | undefined)
      ?.metadata?.referencedImageId;
    if (ref) imageIds.add(ref);
  }
  const map = useViewerStore.getState().panelImageIdsMap;
  return Object.keys(map).filter((panelId) => (map[panelId] ?? []).some((id) => imageIds.has(id)));
}

async function download(target: ReloadTarget): Promise<ArrayBuffer> {
  forgetDerivedScanFile(target.sessionId, target.scanId);
  try {
    return await downloadDerivedScanFile(target.sessionId, target.scanId);
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err);
    throw new Error(`Could not download the server version (scan ${target.scanId}): ${why}`);
  }
}

/**
 * Reload `containerId` from `target` on the server, replacing the local container.
 * Throws — with the local container untouched — when it is not shown in any viewport,
 * or the download or load fails.
 */
export async function reloadContainerFromServer(
  containerId: string,
  target: ReloadTarget,
): Promise<ReloadedContainer> {
  const kind = kindOf(containerId);
  return kind === 'SR'
    ? reloadMeasurements(containerId, target)
    : reloadSegmentation(containerId, kind, target);
}

async function reloadSegmentation(
  containerId: string,
  kind: ContainerKind,
  target: ReloadTarget,
): Promise<ReloadedContainer> {
  const segStore = useSegmentationStore.getState();
  const label = segStore.segmentations.find((s) => s.segmentationId === containerId)?.label;
  const viewportIds = primaryFirst(segmentationService.getViewportIdsForSegmentation(containerId));
  if (viewportIds.length === 0) throw new Error('This annotation is not shown in any viewport to reload it into.');
  const [primary, ...others] = viewportIds;
  const viewer = useViewerStore.getState();
  const sourceImageIds = viewer.panelImageIdsMap[primary] ?? [];
  if (sourceImageIds.length === 0) throw new Error('The viewport showing this annotation has no images.');
  const oldOrigin = segStore.xnatOriginMap[containerId];
  const sourceScanId = oldOrigin?.sourceScanId ?? viewer.panelScanMap[primary];
  const projectId = oldOrigin?.projectId ?? viewer.xnatContext?.projectId ?? '';
  const wasActive = segStore.activeSegmentationId === containerId;

  const buffer = await download(target);

  let newId: string;
  try {
    newId = kind === 'RTSTRUCT'
      ? (await segmentationManager.loadRtStructFromArrayBuffer(primary, buffer, sourceImageIds, { label, cleanOnlyLoaded: true })).segmentationId
      : (await segmentationManager.loadSegFromArrayBuffer(primary, buffer, sourceImageIds, { label, cleanOnlyLoaded: true })).segmentationId;
  } catch (err) {
    const why = err instanceof Error ? err.message : String(err);
    throw new Error(`Could not load the server version (scan ${target.scanId}): ${why}`);
  }
  for (const vp of others) {
    try {
      if (kind === 'RTSTRUCT') await segmentationService.ensureContourRepresentation(vp, newId);
      else await segmentationService.addToViewport(vp, newId);
    } catch (err) {
      console.warn(`[containerReload] could not show the reloaded ${newId} on ${vp}:`, err);
    }
  }

  // The server version is in place: drop the local one (its origin, dirty state, history),
  // and with it any save still scheduled for it.
  segmentationService.forgetContainerSave(containerId);
  segmentationManager.removeSegmentation(containerId);
  useTransportStore.getState().remove(containerId);

  if (sourceScanId) {
    useSegmentationStore.getState().setXnatOrigin(newId, {
      scanId: target.scanId,
      sourceScanId,
      projectId,
      sessionId: target.sessionId,
    });
    if (projectId) {
      useSegmentationManagerStore.getState().recordLoaded(
        `${projectId}/${target.sessionId}/${sourceScanId}`,
        target.scanId,
        { segmentationId: newId, loadedAt: Date.now() },
      );
    }
  }
  if (wasActive) useSegmentationStore.getState().setActiveSegmentation(newId);
  // Loading attached it; nothing the user did made it dirty.
  segmentationService.forgetContainerSave(newId);
  return { containerId: newId, kind, viewportIds };
}

async function reloadMeasurements(containerId: string, target: ReloadTarget): Promise<ReloadedContainer> {
  const ann = useAnnotationStore.getState();
  const container = ann.srContainers.find((c) => c.id === containerId);
  const label = container?.label ?? 'Measurements';
  const memberUids = srMemberUids(containerId);
  const viewportIds = primaryFirst(srViewportIds(memberUids));
  const viewer = useViewerStore.getState();
  const primary = viewportIds[0] ?? viewer.activeViewportId;
  const sourceImageIds = (primary && viewer.panelImageIdsMap[primary]) || [];
  if (sourceImageIds.length === 0) throw new Error('This annotation is not shown in any viewport to reload it into.');
  const oldOrigin = useSegmentationStore.getState().xnatOriginMap[containerId];

  const buffer = await download(target);

  // Load the server version alongside the local one first (a new container), so a
  // failure leaves the local measurements exactly as they were.
  const before = new Set(useAnnotationStore.getState().srContainers.map((c) => c.id));
  let loaded: { containerId: string; count: number };
  try {
    loaded = await annotationService.loadMeasurementsFromArrayBuffer(
      buffer,
      sourceImageIds,
      { label, xnatScanId: target.scanId },
    );
  } catch (err) {
    for (const c of useAnnotationStore.getState().srContainers) {
      if (!before.has(c.id)) useAnnotationStore.getState().removeSrContainer(c.id);
    }
    const why = err instanceof Error ? err.message : String(err);
    throw new Error(`Could not load the server version (scan ${target.scanId}): ${why}`);
  }
  if (loaded.count === 0) {
    throw new Error(`The server version (scan ${target.scanId}) has no measurements to load.`);
  }
  const newId = loaded.containerId;

  // The server version is in place: drop the local one.
  segmentationService.forgetContainerSave(containerId);
  for (const uid of memberUids) annotationService.removeAnnotation(uid);
  useAnnotationStore.getState().removeSrContainer(containerId);
  useSegmentationStore.getState().clearXnatOrigin(containerId);
  const mgr = useSegmentationManagerStore.getState();
  mgr.clearDirty(containerId);
  if (!mgr.hasDirtySegmentations()) useSegmentationStore.setState({ hasUnsavedChanges: false });
  useTransportStore.getState().remove(containerId);

  const sourceScanId = oldOrigin?.sourceScanId ?? (primary ? viewer.panelScanMap[primary] : undefined);
  if (sourceScanId) {
    useSegmentationStore.getState().setXnatOrigin(newId, {
      scanId: target.scanId,
      sourceScanId,
      projectId: oldOrigin?.projectId ?? viewer.xnatContext?.projectId ?? '',
      sessionId: target.sessionId,
    });
  }
  segmentationService.forgetContainerSave(newId);
  return { containerId: newId, kind: 'SR', viewportIds };
}
