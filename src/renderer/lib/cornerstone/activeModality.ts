/**
 * The DICOM modality (CT/MR/PT/…) of the scan a viewport shows, read from its first
 * image's series metadata. A plain function so services (the hotkey W/L presets) and
 * the `useActiveModality` hook resolve it the same way. `undefined` until metadata is
 * available, which callers treat as "unknown" (presetsForModality falls back to CT).
 */
import { metaData } from '@cornerstonejs/core';

export function modalityOfPanel(
  panelImageIdsMap: Record<string, string[] | undefined>,
  panelId: string,
): string | undefined {
  const imageId = panelImageIdsMap[panelId]?.[0];
  if (!imageId) return undefined;
  try {
    return (metaData.get('generalSeriesModule', imageId) as { modality?: string } | undefined)?.modality;
  } catch {
    return undefined;
  }
}
