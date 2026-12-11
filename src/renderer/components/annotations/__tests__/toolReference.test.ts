/**
 * The user guide's tool reference (docs/user-guide/15-tool-reference.md): its tables are generated from the tool catalog,
 * so the reference cannot drift from the app again (it once listed the pre-family
 * Segmentation tools for weeks after they were merged into families).
 *
 * The block between `<!-- generated:start -->` and `<!-- generated:end -->` must equal
 * what `renderToolReference()` builds from toolCatalog.tsx. To regenerate it:
 *
 *   UPDATE_DOCS=1 npx vitest run src/renderer/components/annotations/__tests__/toolReference.test.ts
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { SEG_FAMILIES, SEG_OPERATIONS, TOOL_LABELS_BEFORE_FAMILIES, toolsForKind, type ToolControl, type ToolDef } from '../toolCatalog';

const DOC = path.resolve(__dirname, '../../../../../docs/user-guide/15-tool-reference.md');
const START = '<!-- generated:start -->';
const END = '<!-- generated:end -->';

/** How each control a tool needs reads in the reference. */
const CONTROL_NAMES: Record<ToolControl, string> = {
  brushSize: 'size (mm)',
  intensityWindow: 'intensity window',
  samplingRadius: 'sample radius',
  editMode: 'Add / Erase',
  semiAuto: 'its own settings',
  contourDraw: 'boundary settings (see *Spline and Live Wire*)',
};

const OPERATION_GROUPS = ['Clean', 'Fill in', 'Segment', 'Check'] as const;

const cell = (s: string): string => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
const controls = (t: ToolDef): string => (t.needs?.length ? t.needs.map((c) => CONTROL_NAMES[c] ?? c).join(', ') : '—');
const row = (cells: string[]): string => `| ${cells.map(cell).join(' | ')} |`;
const table = (head: string[], rows: string[][]): string[] => [row(head), `|${head.map(() => '---').join('|')}|`, ...rows.map(row)];

/** The generated block's body (between the markers), built from the catalog. */
function renderToolReference(): string {
  const segTools = new Map(toolsForKind('SEG').map((t) => [t.id, t]));
  const out: string[] = [];

  out.push('### Segmentation families', '');
  out.push(...table(
    ['Family', 'Tooltip', 'Modes'],
    SEG_FAMILIES.map((f) => [
      `**${f.label}**`,
      f.title,
      f.axes?.length ? f.axes.map((a) => `${a.label}: ${a.options.map((o) => o.label).join(' · ')}`).join('; ') : '—',
    ]),
  ));

  out.push('', '### Segmentation modes', '');
  out.push(...table(
    ['Family', 'Mode row', 'Mode', 'Tooltip'],
    SEG_FAMILIES.flatMap((f) => (f.axes ?? []).flatMap((a) => a.options.map((o) => [f.label, a.label, `**${o.label}**`, o.title]))),
  ));

  out.push('', '### Segmentation tools behind the families', '');
  out.push('Each mode combination is one tool; its former name still finds it in ⌘K.', '');
  out.push(...table(
    ['Family', 'Modes', 'Former name', 'Tooltip', 'Controls'],
    SEG_FAMILIES.flatMap((f) => f.members.map((id) => {
      const t = segTools.get(id);
      const mode = f.modes?.[id];
      const modeText = mode && f.axes
        ? f.axes.map((a) => a.options.find((o) => o.value === mode[a.id])?.label ?? mode[a.id]).join(' · ')
        : '—';
      return [f.label, modeText, `**${TOOL_LABELS_BEFORE_FAMILIES[id] ?? t?.label ?? id}**`, t?.title ?? '', t ? controls(t) : '—'];
    })),
  ));

  for (const [kind, heading] of [['RTSTRUCT', 'Structure tools'], ['SR', 'Measurement tools']] as const) {
    out.push('', `### ${heading}`, '');
    out.push(...table(['Tool', 'Tooltip', 'Controls'], toolsForKind(kind).map((t) => [`**${t.label}**`, t.title, controls(t)])));
  }

  out.push('', '### Segmentation operations', '');
  out.push(...table(
    ['Operation', 'Group', 'Tooltip'],
    OPERATION_GROUPS.flatMap((g) => SEG_OPERATIONS.filter((o) => o.group === g).map((o) => [`**${o.label}**`, g, o.title])),
  ));

  return out.join('\n');
}

function generatedBlock(doc: string): { before: string; body: string; after: string } | null {
  const s = doc.indexOf(START);
  const e = doc.indexOf(END);
  if (s < 0 || e < s) return null;
  return { before: doc.slice(0, s + START.length), body: doc.slice(s + START.length, e).trim(), after: doc.slice(e) };
}

describe('docs/user-guide/15-tool-reference.md', () => {
  it('lists every operation group the catalog uses', () => {
    for (const o of SEG_OPERATIONS) expect(OPERATION_GROUPS as readonly string[]).toContain(o.group);
  });

  it('its generated tables match the tool catalog', () => {
    const doc = fs.readFileSync(DOC, 'utf8');
    const block = generatedBlock(doc);
    expect(block, `the reference needs a ${START} … ${END} block`).not.toBeNull();
    const expected = renderToolReference();
    if (process.env.UPDATE_DOCS === '1' && block!.body !== expected) {
      fs.writeFileSync(DOC, `${block!.before}\n\n${expected}\n\n${block!.after}`);
      return;
    }
    expect(block!.body, 'regenerate with UPDATE_DOCS=1 (see the top of this test)').toBe(expected);
  });
});
