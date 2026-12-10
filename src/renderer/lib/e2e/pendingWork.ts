/**
 * Is the app idle? The E2E readiness signal (e2e/helpers/idle.ts `waitForIdle`).
 *
 * Specs used to guess when the app had finished — a fixed pause, or a poll on some side effect —
 * and a guess sized on a machine with a GPU runs short on CI's software-rendered runners. This
 * lists the work that is still going to change the screen or the stores, so a spec can wait for
 * exactly that and no longer:
 *
 *   - a Cornerstone render queued for the next frame;
 *   - image requests in flight or waiting (not prefetch: it streams the rest of a series in the
 *     background for as long as it takes, and nothing on screen waits for it);
 *   - a volume still streaming in;
 *   - a compute-worker job (the solvers, modules, 3D QC);
 *   - segmentation work: a load, a save or backup being written, the undo-state refresh.
 *
 * Long periodic timers (XNAT autosave, the local backup interval) are deliberately not listed: a
 * spec should not wait on them, and the mock transport turns autosave off unless asked.
 */
import { cache, getRenderingEngines, imageLoadPoolManager, imageRetrievalPoolManager } from '@cornerstonejs/core';
import { computeClient, qcComputeClient } from '../compute/computeClient';
import { segmentationService } from '../cornerstone/segmentationService';

type PoolLike = {
  numRequests?: Record<string, number>;
  getRequestPool?: () => Record<string, Record<string, unknown[]> | unknown[]>;
};

function poolWork(name: string, pool: PoolLike | undefined, out: string[]): void {
  if (!pool) return;
  for (const [type, n] of Object.entries(pool.numRequests ?? {})) {
    if (type !== 'prefetch' && n > 0) out.push(`${name}: ${n} ${type} request(s) in flight`);
  }
  for (const [type, byPriority] of Object.entries(pool.getRequestPool?.() ?? {})) {
    if (type === 'prefetch') continue;
    const waiting = Array.isArray(byPriority)
      ? byPriority.length
      : Object.values(byPriority ?? {}).reduce((sum, q) => sum + (Array.isArray(q) ? q.length : 0), 0);
    if (waiting > 0) out.push(`${name}: ${waiting} ${type} request(s) waiting`);
  }
}

/** What is still in progress, in words (empty: idle). */
export function pendingWork(): string[] {
  const out: string[] = [];
  try {
    for (const engine of getRenderingEngines() ?? []) {
      const e = engine as unknown as { id?: string; _needsRender?: Set<string>; _animationFrameSet?: boolean };
      if ((e._needsRender?.size ?? 0) > 0 || e._animationFrameSet) out.push(`render queued (${e.id ?? 'engine'})`);
    }
  } catch { /* Cornerstone not initialised yet: nothing renders */ }
  poolWork('image load', imageLoadPoolManager as unknown as PoolLike, out);
  poolWork('image retrieval', imageRetrievalPoolManager as unknown as PoolLike, out);
  try {
    for (const v of (cache.getVolumes?.() ?? []) as Array<{ volumeId?: string; loadStatus?: { loading?: boolean } }>) {
      if (v.loadStatus?.loading) out.push(`volume loading (${v.volumeId})`);
    }
  } catch { /* no cache yet */ }
  if (computeClient.isBusy()) out.push('compute job');
  if (qcComputeClient.isBusy()) out.push('3D QC compute job');
  out.push(...segmentationService.pendingWork());
  return out;
}

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Resolve once nothing has been pending for `quietFrames` animation frames in a row (a render
 * often queues the next one, so one empty frame is not enough), or after `timeoutMs` with
 * whatever was still pending — the caller fails with that list, which says what never finished.
 */
export async function waitForIdle(
  { timeoutMs = 30_000, quietFrames = 3 }: { timeoutMs?: number; quietFrames?: number } = {},
): Promise<{ idle: boolean; pending: string[]; ms: number }> {
  const started = performance.now();
  let quiet = 0;
  let pending: string[] = [];
  while (performance.now() - started < timeoutMs) {
    await frame();
    pending = pendingWork();
    quiet = pending.length === 0 ? quiet + 1 : 0;
    if (quiet >= quietFrames) return { idle: true, pending: [], ms: Math.round(performance.now() - started) };
  }
  return { idle: false, pending, ms: Math.round(performance.now() - started) };
}
