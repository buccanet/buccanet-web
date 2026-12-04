import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** The open modals, oldest first: Escape closes the newest only, such as a confirmation over a dialog. */
const open: symbol[] = [];

/** Calls the latest `onClose` on Escape while this modal is the newest one open. */
const useEscape = (onClose: () => void): void => {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const id = Symbol('modal');
    open.push(id);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open.at(-1) === id) {
        close.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      open.splice(open.indexOf(id), 1);
    };
  }, []);
};

const PANEL = 'scroll-thin max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-5 overflow-y-auto '
  + 'rounded-[var(--radius)] border border-line bg-ink-2 p-6 shadow-2xl';

export const Modal = ({ title, onClose, children }: ModalProps) => {
  useEscape(onClose);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={PANEL}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-lg font-semibold">{title}</h2>
        {children}
      </section>
    </div>,
    document.body,
  );
};
