import { createContext, use, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Where short messages show: a slot in the page's flow, above the message field while a room is open, so a message
 * takes its own space and the conversation above it shrinks; without a slot they float over the foot of the page.
 */
const ToastHostContext = createContext<{ host: HTMLElement | null; setHost: (host: HTMLElement | null) => void }>({
  host: null,
  setHost: () => undefined,
});

export const ToastHostProvider = ({ children }: { children: ReactNode }) => {
  const [host, setHost] = useState<HTMLElement | null>(null);
  return <ToastHostContext value={{ host, setHost }}>{children}</ToastHostContext>;
};

/** The slot, placed in the page's flow where the messages should stand, between what they must not cover. */
export const ToastSlot = () => {
  const { setHost } = use(ToastHostContext);
  return <div ref={setHost} className="flex flex-col gap-2 empty:hidden px-4 pb-2" />;
};

/** Floats over the foot of the page, when no slot holds the message. */
const FLOATING = 'fixed inset-x-4 bottom-24 z-[60] mx-auto';
/** Takes its own space in the slot. */
const SLOTTED = 'relative mx-auto w-full';

interface ToastProps {
  children: ReactNode;
  /** The box's look; its place comes from where it shows. */
  className: string;
  role: 'status' | 'region';
  'aria-label'?: string;
}

/** Shows a short message in the slot when there is one, else floating over the foot of the page. */
export const Toast = ({ children, className, ...props }: ToastProps) => {
  const { host } = use(ToastHostContext);
  return createPortal(
    <div {...props} className={`${host ? SLOTTED : FLOATING} ${className}`}>{children}</div>,
    host ?? document.body,
  );
};
