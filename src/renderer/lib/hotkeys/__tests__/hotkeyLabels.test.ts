import { describe, expect, it } from 'vitest';
import type { HotkeyAction } from '@shared/types/hotkeys';
import { DEFAULT_HOTKEY_MAP } from '../defaultHotkeyMap';
import { HOTKEY_GROUP_ORDER, HOTKEY_LABELS, hotkeyLabel } from '../hotkeyLabels';

describe('hotkeyLabels', () => {
  it('every default hotkey action has a human label in a listed group', () => {
    for (const action of Object.keys(DEFAULT_HOTKEY_MAP) as HotkeyAction[]) {
      const entry = hotkeyLabel(action);
      expect(entry, action).toBeDefined();
      expect(entry!.label).not.toContain(action);
      expect(entry!.label).not.toMatch(/\./);
      expect(HOTKEY_GROUP_ORDER).toContain(entry!.group);
    }
  });

  it('labels are unique, so no two actions read the same in the list', () => {
    const labels = Object.values(HOTKEY_LABELS).map((l) => l.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('window presets say what they apply for each modality (they follow the scan)', () => {
    expect(HOTKEY_LABELS['preset.wl.0'].label).toBe('Window preset 1 (CT Soft Tissue · MR Default · PT Default)');
    expect(HOTKEY_LABELS['preset.wl.4'].label).toBe('Window preset 5 (CT Abdomen)');
  });

  it('extension and unknown ids have no app label', () => {
    expect(hotkeyLabel('ext:org.example:next')).toBeUndefined();
    expect(hotkeyLabel('custom.missingBinding' as HotkeyAction)).toBeUndefined();
    expect(hotkeyLabel('toString' as HotkeyAction)).toBeUndefined();
  });
});
