/**
 * Has a Structure's contour geometry actually changed?
 *
 * Cornerstone re-renders a contour whenever it is *invalidated*, and every such render
 * relays SEGMENTATION_DATA_MODIFIED for the contour's segmentation
 * (`ContourSegmentationBaseTool.renderAnnotationInstance`). Invalidation is not an edit:
 * `FrameOfReferenceSpecificAnnotationManager` invalidates every annotation in a frame of
 * reference on IMAGE_VOLUME_MODIFIED, so one brush stroke on a Segmentation re-renders
 * every contour on that scan. Taken as edits, those relays marked saved Structures unsaved.
 *
 * So dirty-tracking for a contour-only segmentation asks this module first. It keeps the
 * last geometry seen for each segmentation — a fingerprint of its contour annotations —
 * and answers whether the geometry now differs from it. Every relay and contour annotation
 * event updates the record (including the ones that arrive while dirty-tracking is
 * suppressed, e.g. during a load), so an unchanged relay is recognisable as one.
 *
 * A segmentation seen for the first time counts as changed: that keeps the behaviour from
 * before this check wherever there is no record to compare against.
 */
import { annotation as csAnnotation } from '@cornerstonejs/tools';

const lastSeen = new Map<string, string>();

/**
 * One render pass relays once per invalidated contour, so a large Structure would be
 * fingerprinted hundreds of times per brush stroke. Each print is cached for the rest of
 * the task. segmentationService drops the cache on every annotation event it hears
 * (`invalidateContourGeometryCache`), the signal that geometry may have moved, so a change
 * made and relayed within one task is not hidden by a stale print.
 */
const taskCache = new Map<string, string>();
let cacheFlushQueued = false;

function round(n: number): string {
  return Number.isFinite(n) ? n.toFixed(4) : String(n);
}

/** A fingerprint of the segmentation's contour annotations: which ones, on which segment, where. */
export function contourFingerprint(segmentationId: string): string {
  const cached = taskCache.get(segmentationId);
  if (cached !== undefined) return cached;

  const parts: string[] = [];
  const all = (csAnnotation.state.getAllAnnotations?.() ?? []) as Array<{
    annotationUID?: string;
    data?: {
      segmentation?: { segmentationId?: string; segmentIndex?: number };
      contour?: { polyline?: ArrayLike<ArrayLike<number>> };
      handles?: { points?: ArrayLike<ArrayLike<number>> };
    };
  }>;
  for (const ann of all) {
    const seg = ann.data?.segmentation;
    if (seg?.segmentationId !== segmentationId) continue;
    const points = ann.data?.contour?.polyline ?? ann.data?.handles?.points ?? [];
    let sx = 0, sy = 0, sz = 0, sw = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const x = Number(p[0]) || 0, y = Number(p[1]) || 0, z = Number(p[2]) || 0;
      sx += x; sy += y; sz += z;
      sw += (i + 1) * (x + 2 * y + 3 * z); // order-sensitive, so a reshuffle counts
    }
    parts.push(`${ann.annotationUID}|${seg.segmentIndex}|${points.length}|${round(sx)}|${round(sy)}|${round(sz)}|${round(sw)}`);
  }
  parts.sort();
  const print = parts.join(';');

  taskCache.set(segmentationId, print);
  if (!cacheFlushQueued) {
    cacheFlushQueued = true;
    queueMicrotask(() => { taskCache.clear(); cacheFlushQueued = false; });
  }
  return print;
}

/**
 * Record the segmentation's current contour geometry and report whether it differs from
 * the last geometry recorded (true when there is no record yet). `fresh` skips the
 * per-task cache — for callers acting on an annotation event, which may run before the
 * cache's own listener has dropped it.
 */
export function noteContourGeometry(segmentationId: string, fresh = false): boolean {
  if (fresh) taskCache.delete(segmentationId);
  const print = contourFingerprint(segmentationId);
  const previous = lastSeen.get(segmentationId);
  lastSeen.set(segmentationId, print);
  return previous === undefined || previous !== print;
}

/** An annotation changed somewhere: no cached print can be trusted. */
export function invalidateContourGeometryCache(): void {
  taskCache.clear();
}

/** Forget a segmentation (removed, or reloaded from the server). */
export function forgetContourGeometry(segmentationId: string): void {
  lastSeen.delete(segmentationId);
  taskCache.delete(segmentationId);
}

/** Test hook: clear every record. */
export function resetContourGeometry(): void {
  lastSeen.clear();
  taskCache.clear();
}
