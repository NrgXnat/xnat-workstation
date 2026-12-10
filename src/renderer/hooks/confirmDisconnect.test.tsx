import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  hasDirty: vi.fn(() => true),
  flushAutoSaveNow: vi.fn(async () => true),
}));

vi.mock('../lib/segmentation/segmentationManagerSingleton', () => ({
  segmentationManager: { hasDirtySegmentations: mocks.hasDirty },
}));
vi.mock('../lib/cornerstone/segmentationService', () => ({
  segmentationService: { flushAutoSaveNow: mocks.flushAutoSaveNow },
}));

import AppDialogHost from '../components/dialog/AppDialogHost';
import { useDialogStore } from '../stores/dialogStore';
import { confirmDisconnect } from './confirmDisconnect';

/** Starts confirmDisconnect and waits until its first question is on screen. */
// (Returns a box: an async function returning the promise itself would wait for it.)
async function ask(): Promise<{ answer: Promise<boolean> }> {
  let answer!: Promise<boolean>;
  await act(async () => { answer = confirmDisconnect(); });
  await screen.findByRole('dialog', { name: 'Unsaved Annotations' });
  return { answer };
}

describe('confirmDisconnect — sign-out with unsaved annotations', () => {
  beforeEach(() => {
    useDialogStore.setState(useDialogStore.getInitialState(), true);
    mocks.hasDirty.mockReturnValue(true);
    mocks.flushAutoSaveNow.mockClear();
    mocks.flushAutoSaveNow.mockResolvedValue(true);
  });

  it('offers Save Draft, Discard and Cancel; Cancel stays signed in without flushing', async () => {
    const user = userEvent.setup();
    render(<AppDialogHost />);
    const pending = (await ask()).answer;

    const dialog = screen.getByRole('dialog', { name: 'Unsaved Annotations' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Save Draft' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Discard' })).toBeInTheDocument();
    // The safe action holds focus, so Enter never discards or signs out.
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await expect(pending).resolves.toBe(false);
    expect(mocks.flushAutoSaveNow).not.toHaveBeenCalled();
    expect(useDialogStore.getState().active).toBeNull();
  });

  it('Escape and the backdrop mean Cancel, not Discard', async () => {
    const user = userEvent.setup();
    render(<AppDialogHost />);

    let pending = (await ask()).answer;
    await user.keyboard('{Escape}');
    await expect(pending).resolves.toBe(false);
    expect(useDialogStore.getState().active).toBeNull();

    pending = (await ask()).answer;
    await user.click(screen.getByLabelText('Close dialog'));
    await expect(pending).resolves.toBe(false);
    expect(useDialogStore.getState().active).toBeNull();
    expect(mocks.flushAutoSaveNow).not.toHaveBeenCalled();
  });

  it('Enter acts on the focused button (Cancel by default)', async () => {
    const user = userEvent.setup();
    render(<AppDialogHost />);
    const pending = (await ask()).answer;
    await user.keyboard('{Enter}');
    await expect(pending).resolves.toBe(false);
    expect(mocks.flushAutoSaveNow).not.toHaveBeenCalled();
  });

  it('Save Draft flushes the draft and signs out', async () => {
    const user = userEvent.setup();
    render(<AppDialogHost />);
    const pending = (await ask()).answer;
    await user.click(screen.getByRole('button', { name: 'Save Draft' }));
    await expect(pending).resolves.toBe(true);
    expect(mocks.flushAutoSaveNow).toHaveBeenCalledTimes(1);
  });

  it('Discard still asks for the danger confirmation', async () => {
    const user = userEvent.setup();
    render(<AppDialogHost />);
    const pending = (await ask()).answer;
    await user.click(screen.getByRole('button', { name: 'Discard' }));
    await screen.findByRole('dialog', { name: 'Discard Unsaved Annotations' });
    await user.click(screen.getByRole('button', { name: 'Disconnect' }));
    await expect(pending).resolves.toBe(true);
    expect(mocks.flushAutoSaveNow).not.toHaveBeenCalled();
  });

  it('nothing unsaved: no question', async () => {
    mocks.hasDirty.mockReturnValue(false);
    await expect(confirmDisconnect()).resolves.toBe(true);
    expect(useDialogStore.getState().active).toBeNull();
  });
});
