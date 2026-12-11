import { useEffect, useLayoutEffect, useState, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { Check, SendHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import type { ChatMessage, MemberInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setTyping } from '../actions';
import { conversationStrings } from '../constants/conversationStrings';
import { messageStrings } from '../constants/messageStrings';
import type { ComposerModeState } from '../hooks/useComposerMode';
import { useDraft } from '../hooks/useDraft';
import { useMentionPicker } from '../hooks/useMentionPicker';
import { useQueuedSend } from '../hooks/useQueuedSend';
import { ComposerBanner } from './ComposerBanner';
import { MentionList } from './MentionList';

interface ComposerProps {
  roomId: string;
  members: MemberInfo[];
  me: string;
  /** The person may name everyone with `@all`, as a room admin. */
  admin: boolean;
  /** The draft the room kept, restored as written. */
  draft: string;
  placeholder: string;
  /** Takes each message the outbox saved, so its bubble shows at once. */
  onQueued: (message: ChatMessage) => void;
  /** A reply or an edit in progress. */
  composerMode: ComposerModeState;
}

const FIELD = 'scroll-thin max-h-40 min-h-11 flex-1 resize-none overflow-y-auto rounded-control border border-line '
  + 'bg-surface px-4 py-2 text-body outline-none placeholder:text-muted focus:border-accent-fg';

/** True while an input method composes a character, such as a Chinese or Japanese candidate the person confirms. */
const composing = (event: KeyboardEvent): boolean => event.nativeEvent.isComposing || event.keyCode === 229;

/** The field grows with its text up to its maximum height, then scrolls. */
const useAutoHeight = (field: RefObject<HTMLTextAreaElement | null>, text: string): void => {
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) {
      return;
    }
    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight + element.offsetHeight - element.clientHeight}px`;
  }, [field, text]);
};

type Picker = ReturnType<typeof useMentionPicker>;

/**
 * An edit borrows the field: the draft steps aside while the person edits, and comes back once the edit is sent or
 * cancelled. A reply or an edit puts the caret in the field. Returns the draft to keep, which stays still while
 * editing.
 */
const useBorrowedField = (picker: Picker, composerMode: ComposerModeState): string => {
  const { mode } = composerMode;
  const [stash, setStash] = useState<string | null>(null);
  const { setText, field } = picker;
  const editText = mode?.kind === 'edit' ? mode.text : null;
  useEffect(() => {
    if (editText !== null) {
      setStash((held) => held ?? picker.text);
      setText(editText);
    } else if (stash !== null) {
      setText(stash);
      setStash(null);
    }
    // Only a change of mode moves the field; the text typed meanwhile is the person's.
  }, [editText, mode?.message.id]);
  useEffect(() => {
    if (mode) {
      field.current?.focus({ preventScroll: true });
    }
  }, [mode, field]);
  return stash ?? picker.text;
};

/**
 * What a key does in the field: the `@` picker's keys first, Escape leaves a reply or an edit, Enter sends and Shift
 * Enter adds a line. A key that confirms an input method candidate does nothing more.
 */
const keysOf = (picker: Picker, { leave, send }: { leave: (() => void) | null; send: () => void }) =>
  (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (composing(event) || picker.pickerKey(event)) {
      return;
    }
    if (event.key === 'Escape' && leave) {
      event.preventDefault();
      leave();
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

/**
 * The message field of one room. Enter sends and Shift Enter adds a line; a key that confirms an input method
 * candidate never sends. Sending saves the text in the outbox and never waits for the network, and texts sent in a
 * row leave in that order. Escape leaves a reply or an edit.
 */
export const Composer = (props: ComposerProps) => {
  const { roomId, members, me, admin, draft, placeholder, onQueued, composerMode } = props;
  const session = useSession();
  const picker = useMentionPicker(members, me, draft, admin);
  const { mode, setMode, end } = composerMode;
  const { send, error } = useQueuedSend({
    roomId, text: picker.text, setText: picker.setText, onQueued, mode, setMode,
  });
  useDraft(roomId, useBorrowedField(picker, composerMode));
  useAutoHeight(picker.field, picker.text);

  const onKeyDown = keysOf(picker, { leave: mode ? end : null, send });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };

  return (
    <form onSubmit={submit} className="relative border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {picker.candidates.length > 0 ? (
        <MentionList candidates={picker.candidates} picked={picker.picked} onPick={picker.mention} />
      ) : null}
      {mode ? <ComposerBanner mode={mode} onCancel={end} /> : null}
      {error ? <p role="alert" className="px-1 pb-2 text-label text-danger">{error}</p> : null}
      <div className="flex items-end gap-2">
        <textarea
          ref={picker.field} aria-label={conversationStrings.field} rows={1} value={picker.text}
          placeholder={placeholder} className={FIELD} onKeyDown={onKeyDown}
          onChange={(event) => {
            picker.onChange(event);
            void setTyping(session, roomId, event.target.value.trim() !== '');
          }}
          onSelect={(event) => picker.setCaret(event.currentTarget.selectionStart)}
        />
        <Button
          type="submit" size="icon" disabled={!picker.text.trim()}
          aria-label={mode?.kind === 'edit' ? messageStrings.saveEdit : conversationStrings.send}
        >
          <Icon icon={mode?.kind === 'edit' ? Check : SendHorizontal} className="rtl:-scale-x-100" />
        </Button>
      </div>
    </form>
  );
};
