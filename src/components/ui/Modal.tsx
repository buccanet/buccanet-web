import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { useLeave } from './useLeave';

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

const PANEL = 'enter-overlay scroll-thin max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-5 overflow-y-auto '
  + 'rounded-sheet border border-line bg-surface p-6 shadow-overlay';

const SCRIM = 'fixed inset-0 z-50 flex items-end justify-center bg-scrim p-4 transition-opacity starting:opacity-0 '
  + 'data-leaving:pointer-events-none data-leaving:opacity-0 sm:items-center';

/** A dialog over a scrim. Escape and a press on the scrim close it, fading out from where its entry stands. */
export const Modal = ({ title, onClose, children }: ModalProps) => {
  const scrim = useRef<HTMLDivElement>(null);
  const { leaving, leave } = useLeave(scrim, onClose);
  useEscape(leave);
  return createPortal(
    <div ref={scrim} data-leaving={leaving || undefined} className={SCRIM} onClick={leave}>
      <section
        role="dialog" aria-modal="true" aria-label={title} data-leaving={leaving || undefined} className={PANEL}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-title font-semibold">{title}</h2>
        {children}
      </section>
    </div>,
    document.body,
  );
};
