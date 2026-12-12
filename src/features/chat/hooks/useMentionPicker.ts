import { useLayoutEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type RefObject } from 'react';

import type { MemberInfo } from '@/sdk/types';

import { insertMention, mentionCandidates, mentionQuery } from '../utils/mentionQuery';

const PICKER_KEYS = ['ArrowUp', 'ArrowDown', 'Enter', 'Tab'];

/** The pick an arrow key moves to, round the list. */
const movedPick = (key: string, picked: number, count: number): number =>
  (picked + (key === 'ArrowUp' ? -1 : 1) + count) % count;

interface PickerKeys {
  candidates: MemberInfo[];
  picked: number;
  setPicked: (picked: number) => void;
  mention: (member: MemberInfo) => void;
}

/** Moves or takes the pick; false when the key is not the picker's. */
const keysOf = ({ candidates, picked, setPicked, mention }: PickerKeys) =>
  (event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
    if (candidates.length === 0 || !PICKER_KEYS.includes(event.key)) {
      return false;
    }
    event.preventDefault();
    const chosen = candidates[Math.min(picked, candidates.length - 1)];
    if (event.key.startsWith('Arrow')) {
      setPicked(movedPick(event.key, picked, candidates.length));
    } else if (chosen) {
      mention(chosen);
    }
    return true;
  };

/**
 * Puts the caret where a mention left it, in the same commit as the text, so keys typed right after a pick land
 * after the name.
 */
const useCaretAfter = (field: RefObject<HTMLTextAreaElement | null>, text: string) => {
  const pending = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (pending.current !== null) {
      field.current?.setSelectionRange(pending.current, pending.current);
      pending.current = null;
    }
  }, [field, text]);
  return (caret: number) => {
    pending.current = caret;
  };
};

/**
 * The text of a message field and the `@` picker over it: the members to name, `@all` for an admin, the one picked,
 * and the keys that move it.
 */
export const useMentionPicker = (members: MemberInfo[], me: string, initial = '', admin = false) => {
  const [text, setText] = useState(initial);
  const [caret, setCaret] = useState(initial.length);
  const [picked, setPicked] = useState(0);
  const field = useRef<HTMLTextAreaElement>(null);
  const placeCaret = useCaretAfter(field, text);
  const query = mentionQuery(text, caret);
  const candidates = query ? mentionCandidates(query, members, me, admin) : [];

  const mention = (member: MemberInfo) => {
    if (!query) {
      return;
    }
    const next = insertMention(text, caret, query, member);
    setText(next.text);
    setCaret(next.caret);
    setPicked(0);
    placeCaret(next.caret);
    field.current?.focus();
  };

  const pickerKey = keysOf({ candidates, picked, setPicked, mention });

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    setCaret(event.target.selectionStart);
    setPicked(0);
  };

  /** Puts text at the caret, such as an emoji from the panel, and the caret after it. */
  const insert = (added: string) => {
    const at = Math.min(caret, text.length);
    setText(text.slice(0, at) + added + text.slice(at));
    setCaret(at + added.length);
    placeCaret(at + added.length);
  };

  return { text, setText, field, candidates, picked, mention, insert, pickerKey, onChange, setCaret };
};
