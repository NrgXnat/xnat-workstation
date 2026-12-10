/**
 * Metadata Store — holds DICOM overlay metadata per panel.
 *
 * Updated on each STACK_NEW_IMAGE event by the CornerstoneViewport component
 * via metadataService.getOverlayData(). Keyed by panelId (e.g. 'panel_0').
 */
import { create } from 'zustand';
import type { OverlayMetadata } from '@shared/types/dicom';
import { EMPTY_OVERLAY } from '@shared/types/dicom';

interface MetadataStore {
  overlays: Record<string, OverlayMetadata>;
  _updateOverlay: (panelId: string, data: OverlayMetadata) => void;
  /** Update only the per-slice Slice Location (the rest is series-level). */
  _updateSliceLocation: (panelId: string, sliceLocation: string) => void;
  _clearOverlay: (panelId: string) => void;
  _reset: () => void;
}

export const useMetadataStore = create<MetadataStore>((set) => ({
  overlays: {},

  _updateOverlay: (panelId, data) =>
    set((s) => ({
      overlays: { ...s.overlays, [panelId]: data },
    })),

  _updateSliceLocation: (panelId, sliceLocation) =>
    set((s) => {
      const current = s.overlays[panelId] ?? EMPTY_OVERLAY;
      if (current.sliceLocation === sliceLocation) return s;
      return { overlays: { ...s.overlays, [panelId]: { ...current, sliceLocation } } };
    }),

  _clearOverlay: (panelId) =>
    set((s) => {
      const { [panelId]: _, ...rest } = s.overlays;
      return { overlays: rest };
    }),

  _reset: () => set({ overlays: {} }),
}));
