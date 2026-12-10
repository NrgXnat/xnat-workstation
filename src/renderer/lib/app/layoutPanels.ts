/**
 * Which viewports a unified layout mounts, and which panel's images each one shows.
 *
 * The same mapping useViewportLayout renders from (single / MPR panels all show panel_0's
 * scan, a grid panel its own, the QC layout its source beside a 3D view), kept as a pure
 * function so a layout change can be judged BEFORE it is applied: which viewports close,
 * or start showing something else, and so take their annotations off the screen.
 */
import { viewportLayoutService } from '../cornerstone/viewportLayoutService';
import { useUnifiedLayoutStore, type UnifiedLayout } from '../../stores/unifiedLayoutStore';

/** Must match useViewportLayout's QC_3D_PANEL_ID. */
const QC_3D_PANEL_ID = 'panel_qc3d';

/** viewport id → the panel whose images it renders. */
export function panelSourcesOf(layout: UnifiedLayout): Map<string, string> {
  const out = new Map<string, string>();
  if (layout.kind === 'qc-3d') {
    const images = layout.imageSource ?? layout.source;
    out.set(layout.source, images);
    out.set(QC_3D_PANEL_ID, images);
  } else if (layout.kind === 'grid') {
    for (const p of viewportLayoutService.gridPanels(layout.rows, layout.cols)) {
      out.set(p.panelId, p.sourcePanelId ?? p.panelId);
    }
  } else {
    for (const p of viewportLayoutService.getPresetPanels(layout.kind)) out.set(p.panelId, 'panel_0');
  }
  return out;
}

/** The viewports the current layout mounts. */
export function mountedViewportIds(): string[] {
  return Array.from(panelSourcesOf(useUnifiedLayoutStore.getState().layout).keys());
}

/**
 * Viewports whose content goes away when `from` becomes `to`: those that close, and
 * those that stay but switch to another panel's images (a grid panel becoming an MPR
 * plane of panel_0's scan).
 */
export function viewportsLeftBy(from: UnifiedLayout, to: UnifiedLayout): string[] {
  const before = panelSourcesOf(from);
  const after = panelSourcesOf(to);
  return Array.from(before.entries())
    .filter(([vp, source]) => after.get(vp) !== source)
    .map(([vp]) => vp);
}
