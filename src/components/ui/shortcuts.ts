import { useEffect, useRef } from 'react';

/**
 * Keyboard shortcuts of the app: the command key on Apple systems and Control elsewhere, or Alt, with one key. A
 * shortcut never fires while an input method composes text, and by default not while a text field has the focus.
 */
export interface Shortcut {
  modifier: 'primary' | 'alt';
  /** The `KeyboardEvent.key`, such as `k`, `/` or `ArrowUp`. */
  key: string;
}

const APPLE = /Mac|iPhone|iPad/.test(navigator.userAgent);

const SYMBOLS: Record<string, string> = { ArrowUp: '↑', ArrowDown: '↓' };

const keyName = (key: string): string => SYMBOLS[key] ?? key.toUpperCase();

/** A shortcut as the system names it, such as `⌘K` on a Mac and `Ctrl+K` elsewhere. */
export const shortcutLabel = ({ modifier, key }: Shortcut): string => {
  if (APPLE) {
    return `${modifier === 'primary' ? '⌘' : '⌥'}${keyName(key)}`;
  }
  return `${modifier === 'primary' ? 'Ctrl' : 'Alt'}+${keyName(key)}`;
};

/** The shortcut for `aria-keyshortcuts`. */
export const ariaShortcut = ({ modifier, key }: Shortcut): string => {
  const held = modifier === 'alt' ? 'Alt' : APPLE ? 'Meta' : 'Control';
  return `${held}+${key.length === 1 ? key.toUpperCase() : key}`;
};

const matches = (event: KeyboardEvent, { modifier, key }: Shortcut): boolean => {
  const primary = APPLE ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  const held = modifier === 'primary' ? primary && !event.altKey : event.altKey && !event.metaKey && !event.ctrlKey;
  return held && !event.shiftKey && event.key.toLowerCase() === key.toLowerCase();
};

/** Where a shortcut fires: anywhere, outside text fields, or outside text fields that hold text. */
export type ShortcutScope = 'anywhere' | 'outsideFields' | 'emptyFields';

const inField = (target: EventTarget | null): HTMLElement | null =>
  (target instanceof HTMLElement ? target.closest<HTMLElement>('input, textarea, [contenteditable="true"]') : null);

const allowed = (event: KeyboardEvent, scope: ShortcutScope): boolean => {
  const field = inField(event.target);
  if (!field || scope === 'anywhere') {
    return true;
  }
  const value = field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement ? field.value : 'x';
  return scope === 'emptyFields' && value === '';
};

/** Runs `handler` on a shortcut, while `enabled`. */
export const useShortcut = (shortcut: Shortcut, handler: () => void, scope: ShortcutScope, enabled = true): void => {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });
  const { modifier, key } = shortcut;
  useEffect(() => {
    if (!enabled) {
      return undefined;
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.isComposing || event.defaultPrevented || !matches(event, { modifier, key }) || !allowed(event, scope)) {
        return;
      }
      event.preventDefault();
      latest.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modifier, key, scope, enabled]);
};
