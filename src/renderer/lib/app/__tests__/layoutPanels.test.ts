import { describe, expect, it } from 'vitest';
import { viewportsLeftBy } from '../layoutPanels';

const grid = (rows: number, cols: number) => ({ kind: 'grid' as const, rows, cols });

/** Which viewports lose their content when the layout changes — what the leave guard asks about. */
describe('viewportsLeftBy', () => {
  it('a shrink closes the viewports that are no longer in the grid', () => {
    expect(viewportsLeftBy(grid(2, 2), grid(1, 2))).toEqual(['panel_2', 'panel_3']);
    expect(viewportsLeftBy(grid(1, 2), grid(1, 1))).toEqual(['panel_1']);
  });

  it('adding viewports takes nothing away', () => {
    expect(viewportsLeftBy({ kind: 'single' }, grid(2, 2))).toEqual([]);
    expect(viewportsLeftBy(grid(1, 2), grid(2, 2))).toEqual([]);
  });

  it('MPR → 1×1 closes the other planes and keeps panel_0', () => {
    expect(viewportsLeftBy({ kind: 'mpr-2x2' }, grid(1, 1))).toEqual(['panel_1', 'panel_2', 'panel_3']);
  });

  it('a grid panel that becomes an MPR plane of panel_0 loses its own scan', () => {
    expect(viewportsLeftBy(grid(1, 2), { kind: 'mpr-2x2' })).toEqual(['panel_1']);
  });

  it('the QC layout keeps its source and closes the rest of a grid', () => {
    expect(viewportsLeftBy(grid(1, 2), { kind: 'qc-3d', source: 'panel_1', imageSource: 'panel_1' })).toEqual(['panel_0']);
    expect(viewportsLeftBy({ kind: 'mpr-2x2' }, { kind: 'qc-3d', source: 'panel_2', imageSource: 'panel_0' }))
      .toEqual(['panel_0', 'panel_1', 'panel_3']);
  });
});
