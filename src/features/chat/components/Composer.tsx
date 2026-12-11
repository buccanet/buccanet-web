import { useLayoutEffect, type FormEvent, type KeyboardEvent, type RefObject } from 'react';
import { SendHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import type { ChatMessage, MemberInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setTyping } from '../actions';
import { conversationStrings } from '../constants/conversationStrings';
import { useDraft } from '../hooks/useDraft';
import { useMentionPicker } from '../hooks/useMentionPicker';
import { useQueuedSend } from '../hooks/useQueuedSend';
import { MentionList } from './MentionList';

interface ComposerProps {
  roomId: string;
  members: MemberInfo[];
  me: string;
  /** The draft the room kept, restored as written. */
  draft: string;
  placeholder: string;
  /** Takes each message the outbox saved, so its bubble shows at once. */
  onQueued: (message: ChatMessage) => void;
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

/**
 * The message field of one room. Enter sends and Shift Enter adds a line; a key that confirms an input method
 * candidate never sends. Sending saves the text in the outbox and never waits for the network, and texts sent in a
 * row leave in that order.
 */
export const Composer = ({ roomId, members, me, draft, placeholder, onQueued }: ComposerProps) => {
  const session = useSession();
  const picker = useMentionPicker(members, me, draft);
  const { send, error } = useQueuedSend({ roomId, text: picker.text, setText: picker.setText, onQueued });
  useDraft(roomId, picker.text);
  useAutoHeight(picker.field, picker.text);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (composing(event) || picker.pickerKey(event)) {
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  return (
    <form onSubmit={submit} className="relative border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {picker.candidates.length > 0 ? (
        <MentionList candidates={picker.candidates} picked={picker.picked} onPick={picker.mention} />
      ) : null}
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
        <Button type="submit" size="icon" disabled={!picker.text.trim()} aria-label={conversationStrings.send}>
          <Icon icon={SendHorizontal} className="rtl:-scale-x-100" />
        </Button>
      </div>
    </form>
  );
};
