import { useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react';

import type { MemberInfo } from '@/sdk/types';

import { insertMention, mentionCandidates, mentionQuery } from '../utils/mentionQuery';

const PICKER_KEYS = ['ArrowUp', 'ArrowDown', 'Enter', 'Tab'];

/** The pick an arrow key moves to, round the list. */
const movedPick = (key: string, picked: number, count: number): number =>
  (picked + (key === 'ArrowUp' ? -1 : 1) + count) % count;

/**
 * The text of a message field and the `@` picker over it: the members to name, `@all` for an admin, the one picked,
 * and the keys that move it.
 */
export const useMentionPicker = (members: MemberInfo[], me: string, initial = '', admin = false) => {
  const [text, setText] = useState(initial);
  const [caret, setCaret] = useState(initial.length);
  const [picked, setPicked] = useState(0);
  const field = useRef<HTMLTextAreaElement>(null);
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
    requestAnimationFrame(() => field.current?.setSelectionRange(next.caret, next.caret));
    field.current?.focus();
  };

  /** Moves or takes the pick; false when the key is not the picker's. */
  const pickerKey = (event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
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

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setText(event.target.value);
    setCaret(event.target.selectionStart);
    setPicked(0);
  };

  return { text, setText, field, candidates, picked, mention, pickerKey, onChange, setCaret };
};
