/**
 * Default names for containers created in the panel: "Segmentation N", "Structure N",
 * "Measurement N", each kind numbered on its own.
 *
 * They used to share one counter, so the first Structure made after a Segmentation was
 * "Structure 2", and an imported SEG consumed a number as well. N is now read from the
 * labels already in use for that kind: the lowest number no existing container of the
 * kind is called. A label that is not exactly "<Kind> <N>" — an imported SEG's series
 * description, the implicit "Measurements" set, a renamed container — takes no number.
 */
export type DefaultLabelPrefix = 'Segmentation' | 'Structure' | 'Measurement';

export function nextDefaultContainerLabel(prefix: DefaultLabelPrefix, existingLabels: Iterable<string>): string {
  const pattern = new RegExp(`^${prefix} (\\d+)$`);
  const used = new Set<number>();
  for (const label of existingLabels) {
    const m = pattern.exec(label.trim());
    if (m) used.add(Number(m[1]));
  }
  let n = 1;
  while (used.has(n)) n++;
  return `${prefix} ${n}`;
}
