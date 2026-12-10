/**
 * How Settings › Hotkeys names each action, and the group it is listed under.
 *
 * Every app action needs an entry: the map is typed over every non-extension
 * HotkeyAction, so adding an action without a label fails the typecheck. Names follow
 * the annotation toolbox (toolCatalog) and the viewport readout where those name the
 * same tool. Extension actions are named by their extension (commandForAction).
 */
import type { HotkeyAction } from '@shared/types/hotkeys';
import { CT_WL_PRESETS, MR_WL_PRESETS, PT_WL_PRESETS } from '@shared/types/viewer';

export type HotkeyGroup =
  | 'Navigation'
  | 'Viewport'
  | 'Layout'
  | 'Tools'
  | 'Annotation'
  | 'Edit'
  | 'Panels'
  | 'Window presets';

/** The order the groups are listed in (extension commands follow, under "Extensions"). */
export const HOTKEY_GROUP_ORDER: readonly HotkeyGroup[] = [
  'Navigation', 'Viewport', 'Layout', 'Tools', 'Annotation', 'Edit', 'Panels', 'Window presets',
];

export type AppHotkeyAction = Exclude<HotkeyAction, `ext:${string}`>;

export interface HotkeyLabel {
  label: string;
  group: HotkeyGroup;
}

/**
 * Ctrl+N applies the N-th preset of the active scan's modality (hotkeyService), so the
 * label lists what it is for each modality that has one — e.g.
 * "Window preset 3 (CT Bone · MR T2 / Fluid)".
 */
function windowPreset(index: number): HotkeyLabel {
  const names = ([['CT', CT_WL_PRESETS], ['MR', MR_WL_PRESETS], ['PT', PT_WL_PRESETS]] as const)
    .filter(([, presets]) => presets[index])
    .map(([modality, presets]) => `${modality} ${presets[index].name}`);
  return { label: `Window preset ${index + 1} (${names.join(' · ')})`, group: 'Window presets' };
}

export const HOTKEY_LABELS: { [A in AppHotkeyAction]: HotkeyLabel } = {
  // Navigation
  'slice.prev': { label: 'Previous slice', group: 'Navigation' },
  'slice.next': { label: 'Next slice', group: 'Navigation' },
  'slice.prevPage': { label: 'Back 10 slices', group: 'Navigation' },
  'slice.nextPage': { label: 'Forward 10 slices', group: 'Navigation' },
  'slice.first': { label: 'First slice', group: 'Navigation' },
  'slice.last': { label: 'Last slice', group: 'Navigation' },
  'panel.nextViewport': { label: 'Next viewport', group: 'Navigation' },
  'panel.prevViewport': { label: 'Previous viewport', group: 'Navigation' },

  // Viewport
  'viewport.reset': { label: 'Reset viewport', group: 'Viewport' },
  'viewport.toggleInvert': { label: 'Invert grayscale', group: 'Viewport' },
  'viewport.rotate90': { label: 'Rotate 90°', group: 'Viewport' },
  'viewport.flipH': { label: 'Flip horizontal', group: 'Viewport' },
  'viewport.flipV': { label: 'Flip vertical', group: 'Viewport' },
  'viewport.zoomIn': { label: 'Zoom in', group: 'Viewport' },
  'viewport.zoomOut': { label: 'Zoom out', group: 'Viewport' },
  'viewport.toggleCine': { label: 'Play / pause cine', group: 'Viewport' },
  'view.toggleHidePhi': { label: 'Hide / show PHI', group: 'Viewport' },

  // Layout
  'layout.1x1': { label: 'Layout 1 x 1', group: 'Layout' },
  'layout.1x2': { label: 'Layout 1 x 2', group: 'Layout' },
  'layout.2x1': { label: 'Layout 2 x 1', group: 'Layout' },
  'layout.2x2': { label: 'Layout 2 x 2', group: 'Layout' },

  // Tools (viewing)
  'tool.windowLevel': { label: 'Window/Level', group: 'Tools' },
  'tool.pan': { label: 'Pan', group: 'Tools' },
  'tool.zoom': { label: 'Zoom', group: 'Tools' },
  'tool.stackScroll': { label: 'Scroll', group: 'Tools' },
  'tool.crosshairs': { label: 'Crosshairs', group: 'Tools' },
  'tool.probe': { label: 'Probe', group: 'Tools' },
  'probe.hold': { label: 'Probe while held', group: 'Tools' },

  // Annotation (drawing tools, modes and operations)
  'tool.length': { label: 'Length', group: 'Annotation' },
  'tool.angle': { label: 'Angle', group: 'Annotation' },
  'tool.bidirectional': { label: 'Bidirectional', group: 'Annotation' },
  'tool.ellipticalROI': { label: 'Ellipse', group: 'Annotation' },
  'tool.rectangleROI': { label: 'Rectangle (measurement)', group: 'Annotation' },
  'tool.circleROI': { label: 'Circle (measurement)', group: 'Annotation' },
  'tool.arrowAnnotate': { label: 'Arrow', group: 'Annotation' },
  'tool.freehandROI': { label: 'Freehand ROI', group: 'Annotation' },
  'tool.brush': { label: 'Brush', group: 'Annotation' },
  'tool.thresholdBrush': { label: 'Threshold', group: 'Annotation' },
  'tool.paintFill': { label: 'Paint Fill', group: 'Annotation' },
  'tool.circleScissors': { label: 'Circle (segmentation)', group: 'Annotation' },
  'tool.rectangleScissors': { label: 'Rectangle (segmentation)', group: 'Annotation' },
  'tool.labelmapEditWithContour': { label: 'Contour Fill (again: next boundary)', group: 'Annotation' },
  'tool.freehandContour': { label: 'Freehand contour', group: 'Annotation' },
  'tool.splineContour': { label: 'Spline contour', group: 'Annotation' },
  'tool.livewireContour': { label: 'Livewire contour', group: 'Annotation' },
  'tool.sculptor': { label: 'Sculptor', group: 'Annotation' },
  'annotation.toggleEditMode': { label: 'Fill / Erase mode', group: 'Annotation' },
  'brush.decrease': { label: 'Smaller brush', group: 'Annotation' },
  'brush.increase': { label: 'Larger brush', group: 'Annotation' },
  'segmentation.toggleMasks': { label: 'Hide / show masks', group: 'Annotation' },
  'operation.cleanup': { label: 'Cleanup', group: 'Annotation' },
  'review.flythrough': { label: 'Review flythrough', group: 'Annotation' },

  // Edit
  'edit.undo': { label: 'Undo', group: 'Edit' },
  'edit.redo': { label: 'Redo', group: 'Edit' },
  'edit.copy': { label: 'Copy selection', group: 'Edit' },
  'edit.paste': { label: 'Paste', group: 'Edit' },
  'edit.delete': { label: 'Delete selection', group: 'Edit' },

  // Panels
  'panel.toggleSegmentation': { label: 'Annotations panel', group: 'Panels' },
  'panel.findTool': { label: 'Find a tool or operation', group: 'Panels' },

  // Window presets
  'preset.wl.0': windowPreset(0),
  'preset.wl.1': windowPreset(1),
  'preset.wl.2': windowPreset(2),
  'preset.wl.3': windowPreset(3),
  'preset.wl.4': windowPreset(4),
};

/** The label of an app action, or undefined for an extension's or an unknown id. */
export function hotkeyLabel(action: HotkeyAction): HotkeyLabel | undefined {
  return Object.prototype.hasOwnProperty.call(HOTKEY_LABELS, action)
    ? HOTKEY_LABELS[action as AppHotkeyAction]
    : undefined;
}
