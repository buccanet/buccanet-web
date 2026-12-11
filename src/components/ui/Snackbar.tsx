import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

interface SnackbarProps {
  text: string;
  /** The one action it offers, such as Undo. */
  actionLabel: string;
  onAction: () => void;
  /** Called once the time is up or the action ran. */
  onClose: () => void;
  durationMs: number;
}

const BAR = 'enter-overlay fixed inset-x-4 bottom-24 z-[60] mx-auto flex max-w-lg items-center gap-3 rounded-menu '
  + 'bg-fg py-2 ps-4 pe-2 text-label text-canvas shadow-overlay';
const ACTION = 'h-9 shrink-0 rounded-small px-3 font-semibold text-canvas underline underline-offset-2 transition '
  + 'hover:bg-canvas/10 active:bg-canvas/20';

/** A short message at the foot of the screen with one action, gone after `durationMs`. */
export const Snackbar = ({ text, actionLabel, onAction, onClose, durationMs }: SnackbarProps) => {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const timer = window.setTimeout(() => close.current(), durationMs);
    return () => window.clearTimeout(timer);
  }, [text, durationMs]);
  return createPortal(
    <div role="status" aria-live="polite" className={BAR}>
      <span className="min-w-0 flex-1">{text}</span>
      <button
        type="button" className={ACTION}
        onClick={() => {
          onAction();
          close.current();
        }}
      >
        {actionLabel}
      </button>
    </div>,
    document.body,
  );
};
