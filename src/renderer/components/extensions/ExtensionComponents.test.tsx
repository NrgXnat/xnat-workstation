import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExtensionDialog } from './ExtensionComponents';
import { hotkeyService } from '../../lib/hotkeys/hotkeyService';
import { DEFAULT_HOTKEY_MAP } from '../../lib/hotkeys/defaultHotkeyMap';

describe('ExtensionDialog', () => {
  afterEach(() => hotkeyService.uninstall());

  it('closes on Escape with the global hotkey service installed (a modal owns its keys)', () => {
    hotkeyService.setHotkeyMap({ ...DEFAULT_HOTKEY_MAP });
    hotkeyService.install();
    const onClose = vi.fn();
    render(<ExtensionDialog title="Notes" onClose={onClose}>body</ExtensionDialog>);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
