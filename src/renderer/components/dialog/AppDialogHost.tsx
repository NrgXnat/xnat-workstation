import { useEffect, useRef } from 'react';
import { useDialogStore } from '../../stores/dialogStore';

export default function AppDialogHost() {
  const active = useDialogStore((s) => s.active);
  const resolveActive = useDialogStore((s) => s.resolveActive);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isChoice = active?.kind === 'choice';
  // What dismissing (Esc, the backdrop) answers: a choice dialog's Cancel, else "no".
  const dismiss = () => resolveActive(isChoice ? 'cancel' : false);

  // A choice dialog puts focus on Cancel, so Enter is the safe answer and the
  // destructive one is never a single keystroke (the LeaveUnsavedDialog pattern).
  useEffect(() => {
    if (active?.kind === 'choice') cancelRef.current?.focus();
  }, [active]);

  useEffect(() => {
    if (!active) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        resolveActive(active.kind === 'choice' ? 'cancel' : false);
        return;
      }
      // A choice dialog leaves Enter to the focused button.
      if (event.key === 'Enter' && active.kind !== 'choice') {
        resolveActive(true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, resolveActive]);

  if (!active) return null;

  const isConfirm = active.kind === 'confirm';

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Close dialog"
        className="absolute inset-0 bg-zinc-950/70"
        onClick={dismiss}
      />

      <div className="relative w-full max-w-md rounded-xl border border-zinc-700 bg-zinc-900 shadow-2xl" role="dialog" aria-modal="true" aria-label={active.title}>
        <div className="border-b border-zinc-800 px-4 py-3">
          <h3 className="text-sm font-semibold text-zinc-100">{active.title}</h3>
        </div>

        <div className="px-4 py-3">
          <p className="whitespace-pre-wrap text-xs leading-relaxed text-zinc-300">
            {active.message}
          </p>
        </div>

        {isChoice ? (
          <div className="flex items-center justify-between gap-2 border-t border-zinc-800 px-4 py-3">
            <button
              type="button"
              onClick={() => resolveActive('secondary')}
              className={`rounded px-3 py-1.5 text-xs transition-colors ${
                active.secondaryTone === 'danger'
                  ? 'text-red-400 hover:bg-red-950/40 hover:text-red-300'
                  : 'bg-zinc-800 text-zinc-200 hover:bg-zinc-700'
              }`}
            >
              {active.secondaryLabel}
            </button>
            <div className="flex gap-2">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => resolveActive('cancel')}
                className="rounded bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 transition-colors hover:bg-zinc-700"
              >
                {active.cancelLabel}
              </button>
              <button
                type="button"
                onClick={() => resolveActive('primary')}
                className="rounded bg-blue-600 px-3 py-1.5 text-xs text-white transition-colors hover:bg-blue-500"
              >
                {active.confirmLabel}
              </button>
            </div>
          </div>
        ) : (
        <div className="flex items-center justify-end gap-2 border-t border-zinc-800 px-4 py-3">
          {isConfirm && (
            <button
              type="button"
              onClick={() => resolveActive(false)}
              className="rounded bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 transition-colors hover:bg-zinc-700"
            >
              {active.cancelLabel}
            </button>
          )}

          <button
            type="button"
            onClick={() => resolveActive(true)}
            className={`rounded px-3 py-1.5 text-xs transition-colors ${
              active.tone === 'danger'
                ? 'bg-red-600 text-white hover:bg-red-500'
                : 'bg-blue-600 text-white hover:bg-blue-500'
            }`}
          >
            {active.confirmLabel}
          </button>
        </div>
        )}
      </div>
    </div>
  );
}
