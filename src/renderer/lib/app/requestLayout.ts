/**
 * Change the viewport layout through the leave guard (proposal §4.2).
 *
 * `viewerStore.setLayout` is synchronous and asks nothing, so a layout that closed the
 * only viewport showing unsaved work simply took it off the screen: the work stayed
 * loaded, rendering nowhere, and the NEXT scan load prompted about it instead. Every
 * user-facing layout change — the hotkeys, the Layout menu, a custom grid, the 3D QC
 * sheet, a hanging protocol — goes through here instead, so it gets the same
 * Save · Discard · Cancel a scan load does. Cancel keeps the old layout.
 *
 * The state change itself is still the store's; this only decides whether it may happen.
 */
import { LAYOUT_CONFIGS, type LayoutType } from '@shared/types/viewer';
import { useViewerStore } from '../../stores/viewerStore';
import { useUnifiedLayoutStore, type UnifiedLayout } from '../../stores/unifiedLayoutStore';
import { guardLayoutChange, type LeaveGuardOutcome } from './leaveGuard';
import { viewportsLeftBy } from './layoutPanels';

export type LayoutRequest =
  /** A named grid preset (1x1 / 1x2 / 2x1 / 2x2 …) — viewerStore.setLayout. */
  | { preset: LayoutType }
  /** A custom rows × cols grid — viewerStore.setCustomLayout. */
  | { custom: [rows: number, cols: number] }
  /** Any unified layout (the 3D QC sheet switches to qc-3d and back). */
  | { unified: UnifiedLayout };

function clampDim(v: number): number {
  return Math.max(1, Math.min(8, Math.floor(v) || 1));
}

/** The unified layout a request will produce — what the guard judges against. */
export function targetLayoutOf(request: LayoutRequest): UnifiedLayout {
  if ('preset' in request) {
    const cfg = LAYOUT_CONFIGS[request.preset];
    return { kind: 'grid', rows: cfg.rows, cols: cfg.cols };
  }
  if ('custom' in request) {
    return { kind: 'grid', rows: clampDim(request.custom[0]), cols: clampDim(request.custom[1]) };
  }
  return request.unified;
}

function apply(request: LayoutRequest): void {
  if ('preset' in request) useViewerStore.getState().setLayout(request.preset);
  else if ('custom' in request) useViewerStore.getState().setCustomLayout(request.custom[0], request.custom[1]);
  else useUnifiedLayoutStore.getState().setLayout(request.unified);
}

/** A guarded request is waiting on the user. */
let pending = false;

/**
 * Apply `request` once no unsaved work would be left showing nowhere — after the user
 * has saved or discarded it if some would. Resolves 'cancel' (layout unchanged) when the
 * user cancels.
 */
export function requestLayout(request: LayoutRequest): Promise<LeaveGuardOutcome> {
  const closing = viewportsLeftBy(useUnifiedLayoutStore.getState().layout, targetLayoutOf(request));
  if (closing.length === 0) {
    // Nothing leaves the screen (adding viewports, say): apply at once, synchronously,
    // exactly as the store's own action did.
    apply(request);
    return Promise.resolve('proceed');
  }
  // One decision at a time: a second request while the dialog is open (the hotkey
  // pressed again) would replace the open prompt's resolver and strand the first.
  if (pending) return Promise.resolve('cancel');
  pending = true;
  return guardLayoutChange(closing, closing.length === 1 ? 'this viewport' : 'these viewports')
    .then((outcome) => {
      if (outcome === 'proceed') apply(request);
      return outcome;
    })
    .finally(() => {
      pending = false;
    });
}
