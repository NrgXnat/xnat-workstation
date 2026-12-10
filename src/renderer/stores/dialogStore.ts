import { create } from 'zustand';

type DialogKind = 'confirm' | 'alert' | 'choice';
type DialogTone = 'default' | 'danger';

/** The answer to a three-way choice dialog. 'cancel' is Esc, the backdrop, or the Cancel button. */
export type DialogChoice = 'primary' | 'secondary' | 'cancel';
/** A confirm/alert resolves with a boolean; a choice dialog with a DialogChoice. */
export type DialogResult = boolean | DialogChoice;

interface DialogRequest {
  id: number;
  kind: DialogKind;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  tone: DialogTone;
  /** Choice dialogs only: the second action's label and tone (e.g. Discard, danger). */
  secondaryLabel?: string;
  secondaryTone?: DialogTone;
}

interface DialogStore {
  active: DialogRequest | null;
  queue: DialogRequest[];
  enqueue: (request: DialogRequest) => void;
  resolveActive: (result: DialogResult) => void;
}

interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: DialogTone;
}

interface ChoiceDialogOptions {
  title?: string;
  message: string;
  primaryLabel: string;
  secondaryLabel: string;
  secondaryTone?: DialogTone;
  cancelLabel?: string;
}

interface AlertDialogOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
}

const resolvers = new Map<number, (result: DialogResult) => void>();
let nextDialogId = 1;

export const useDialogStore = create<DialogStore>((set, get) => ({
  active: null,
  queue: [],

  enqueue: (request) =>
    set((state) => {
      if (!state.active) {
        return { ...state, active: request };
      }
      return { ...state, queue: [...state.queue, request] };
    }),

  resolveActive: (result) => {
    const { active, queue } = get();
    if (!active) return;

    const resolver = resolvers.get(active.id);
    if (resolver) {
      resolver(result);
      resolvers.delete(active.id);
    }

    const [next, ...rest] = queue;
    set({
      active: next ?? null,
      queue: rest,
    });
  },
}));

export function showConfirmDialog(options: ConfirmDialogOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const id = nextDialogId++;
    resolvers.set(id, (result) => resolve(result === true || result === 'primary'));
    useDialogStore.getState().enqueue({
      id,
      kind: 'confirm',
      title: options.title ?? 'Confirm Action',
      message: options.message,
      confirmLabel: options.confirmLabel ?? 'Confirm',
      cancelLabel: options.cancelLabel ?? 'Cancel',
      tone: options.tone ?? 'default',
    });
  });
}

export function showAlertDialog(options: AlertDialogOptions): Promise<void> {
  return new Promise((resolve) => {
    const id = nextDialogId++;
    resolvers.set(id, () => resolve());
    useDialogStore.getState().enqueue({
      id,
      kind: 'alert',
      title: options.title ?? 'Notice',
      message: options.message,
      confirmLabel: options.confirmLabel ?? 'OK',
      cancelLabel: 'Cancel',
      tone: 'default',
    });
  });
}

/**
 * A three-way question: primary · secondary · Cancel. Esc and the backdrop answer 'cancel',
 * and Cancel holds focus, so Enter is the safe answer (the LeaveUnsavedDialog pattern).
 */
export function showChoiceDialog(options: ChoiceDialogOptions): Promise<DialogChoice> {
  return new Promise((resolve) => {
    const id = nextDialogId++;
    resolvers.set(id, (result) =>
      resolve(result === 'primary' || result === 'secondary' ? result : 'cancel'));
    useDialogStore.getState().enqueue({
      id,
      kind: 'choice',
      title: options.title ?? 'Choose',
      message: options.message,
      confirmLabel: options.primaryLabel,
      secondaryLabel: options.secondaryLabel,
      secondaryTone: options.secondaryTone ?? 'default',
      cancelLabel: options.cancelLabel ?? 'Cancel',
      tone: 'default',
    });
  });
}
