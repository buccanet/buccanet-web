import {
  useEffect, useLayoutEffect, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent, type RefObject,
} from 'react';
import { Check, Keyboard, SendHorizontal, Smile } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { AttachMenu } from '@/features/media/components/AttachMenu';
import { MediaPreview } from '@/features/media/components/MediaPreview';
import { MicButton } from '@/features/media/components/MicButton';
import { RecordingBar } from '@/features/media/components/RecordingBar';
import { mediaStrings } from '@/features/media/constants/mediaStrings';
import type { ComposerMedia } from '@/features/media/hooks/useComposerMedia';
import type { Interruption } from '@/features/media/hooks/useVoiceRecorder';
import { pickFiles } from '@/features/media/utils/filePicker';
import { formatCount } from '@/i18n/catalog';
import { textMaxChars } from '@/sdk/session';
import type { ChatMessage, MemberInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { setTyping } from '../actions';
import { conversationStrings } from '../constants/conversationStrings';
import { messageStrings } from '../constants/messageStrings';
import type { ComposerMode, ComposerModeState } from '../hooks/useComposerMode';
import { useComposerExtras } from '../hooks/useComposerExtras';
import { useDraft } from '../hooks/useDraft';
import { useMentionPicker } from '../hooks/useMentionPicker';
import { useQueuedSend } from '../hooks/useQueuedSend';
import { charCount, showsCount } from '../utils/textLimit';
import { ComposerBanner } from './ComposerBanner';
import { EmojiGrid } from './conversation/EmojiGrid';
import { MentionList } from './MentionList';

interface ComposerProps {
  roomId: string;
  /** The members the `@` picker names; none in a direct chat, which has only the other person. */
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
  /** The attachments and the voice message waiting to be sent. */
  media: ComposerMedia;
}

/** An empty field keeps its hint on one line, cut with an ellipsis, so a narrow screen never doubles its height. */
const FIELD = 'scroll-thin max-h-40 min-h-11 flex-1 resize-none overflow-y-auto rounded-control border border-line '
  + 'bg-surface px-4 py-2 text-body outline-none placeholder:text-muted focus:border-accent-fg '
  + 'placeholder-shown:overflow-hidden placeholder-shown:whitespace-nowrap placeholder:text-ellipsis';
const FORM = 'relative border-t border-line p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]';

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

/** The id of the message the composer answers, if it answers one. */
const replyIdOf = (mode: ComposerMode | null): string | undefined =>
  (mode?.kind === 'reply' ? mode.quote.id : undefined);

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
  }, [editText, mode?.kind === 'edit' ? mode.message.id : null]);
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
 * What a paste in the field does: files go to the preview; text the field has room for stays the browser's paste;
 * longer text is cut at the limit, and the person is told so.
 */
const onPasteIn = (event: ClipboardEvent<HTMLTextAreaElement>, picker: Picker, props: ComposerProps, tell: Tell) => {
  const files = [...event.clipboardData.files];
  if (files.length > 0) {
    event.preventDefault();
    props.media.addFiles(files);
    return;
  }
  const { selectionStart: start, selectionEnd: end } = event.currentTarget;
  const pasted = event.clipboardData.getData('text');
  if (charCount(picker.text) - charCount(picker.text.slice(start, end)) + charCount(pasted) <= textMaxChars()) {
    return;
  }
  event.preventDefault();
  if (picker.insertOver(pasted, { start, end })) {
    tell(conversationStrings.textCut(formatCount(textMaxChars())));
  }
};

type Tell = (notice: string) => void;

/** The count of a text near its limit, such as `15,620 / 16,000`; nothing before the last few hundred characters. */
const LimitCount = ({ text }: { text: string }) => {
  const count = charCount(text);
  const max = textMaxChars();
  if (!showsCount(count, max)) {
    return null;
  }
  return (
    <span aria-live="polite" className="shrink-0 self-end pb-3.5 text-caption tabular-nums text-muted">
      {conversationStrings.textCount(formatCount(count), formatCount(max))}
    </span>
  );
};

const SendButton = ({ editing, disabled }: { editing: boolean; disabled: boolean }) => (
  <Button
    type="submit" size="icon" disabled={disabled}
    aria-label={editing ? messageStrings.saveEdit : conversationStrings.send}
  >
    <Icon icon={editing ? Check : SendHorizontal} className="rtl:-scale-x-100" />
  </Button>
);

type PreviewProps = Pick<ComposerProps, 'roomId' | 'media' | 'composerMode' | 'onQueued'>;

/** The picked items' preview, which sends them as a reply when the composer replies. */
const Preview = ({ roomId, media, composerMode, onQueued }: PreviewProps) => {
  const { mode, end } = composerMode;
  const addMore = () => void pickFiles({ accept: 'image/*,video/*', multiple: true }).then(media.addFiles);
  return (
    <MediaPreview
      roomId={roomId} items={media.items} onItems={media.setItems} onAddMore={addMore} onClose={media.clear}
      replyTo={replyIdOf(mode)}
      onQueued={(message) => {
        onQueued(message);
        end();
      }}
    />
  );
};

/** The field, or the recording in its place while a voice message records. */
interface FieldProps {
  picker: Picker;
  props: ComposerProps;
  onKeyDown: ReturnType<typeof keysOf>;
}

const Field = ({ picker, props, onKeyDown }: FieldProps) => {
  const session = useSession();
  const { roomId, placeholder } = props;
  return (
    <textarea
      ref={picker.field} aria-label={conversationStrings.field} rows={1} value={picker.text}
      placeholder={placeholder} className={FIELD} onKeyDown={onKeyDown}
      onChange={(event) => {
        picker.onChange(event);
        void setTyping(session, roomId, event.target.value.trim() !== '');
      }}
      onSelect={(event) => picker.setCaret(event.currentTarget.selectionStart)}
      onPaste={(event) => onPasteIn(event, picker, props, session.showNotice)}
    />
  );
};

/** Why the recording paused by itself, when the system took the microphone. */
const MicNotice = ({ interrupted }: { interrupted: Interruption | null }) => (interrupted ? (
  <p role="status" className="px-1 pb-2 text-label text-warn">
    {interrupted === 'ended' ? mediaStrings.micGone : mediaStrings.micTaken}
  </p>
) : null);

interface ComposerRowProps {
  props: ComposerProps;
  picker: Picker;
  send: () => void;
  emoji: { open: boolean; toggle: () => void };
  extras: ReturnType<typeof useComposerExtras>['extras'];
}

/** The row under the conversation: the paperclip, the emoji, the field or the recording, and Send or the mic. */
const ComposerRow = ({ props, picker, send, emoji, extras }: ComposerRowProps) => {
  const { media, composerMode } = props;
  const { mode, end } = composerMode;
  const { phase } = media.recorder;
  const sendVoice = () => void media.sendVoice(replyIdOf(mode)).then(end);
  const typed = Boolean(picker.text.trim()) || mode?.kind === 'edit';
  return (
    <div className="flex items-end gap-2">
      {phase === 'idle' ? <AttachMenu onFiles={media.addFiles} extras={extras} /> : null}
      {phase === 'idle' ? (
        <IconButton
          icon={emoji.open ? Keyboard : Smile} active={emoji.open} aria-expanded={emoji.open}
          label={emoji.open ? messageStrings.closeEmojiPanel : messageStrings.emojiPanel}
          onMouseDown={(event) => event.preventDefault()} onClick={emoji.toggle}
        />
      ) : null}
      {phase === 'idle'
        ? <Field picker={picker} props={props} onKeyDown={keysOf(picker, { leave: mode ? end : null, send })} />
        : <RecordingBar recorder={media.recorder} onSend={sendVoice} />}
      <LimitCount text={picker.text} />
      {typed ? <SendButton editing={mode?.kind === 'edit'} disabled={!picker.text.trim()} /> : null}
      {!typed && (phase === 'idle' || phase === 'recording')
        ? <MicButton recorder={media.recorder} onSend={sendVoice} />
        : null}
    </div>
  );
};

/** Sends through the outbox and keeps the draft: a new text or a reply clears the draft as it leaves, an edit not. */
const useSendAndDraft = (props: ComposerProps, picker: Picker) => {
  const { roomId, onQueued, composerMode } = props;
  const { mode, setMode } = composerMode;
  const queued = useQueuedSend({ roomId, text: picker.text, setText: picker.setText, onQueued, mode, setMode });
  const kept = useDraft(roomId, useBorrowedField(picker, composerMode), replyIdOf(mode));
  const send = () => {
    if (mode?.kind !== 'edit') {
      kept.sending();
    }
    queued.send();
  };
  return { send, error: queued.error };
};

/**
 * The message field of one room, with the paperclip, the emoji panel and the microphone. Enter sends and Shift Enter
 * adds a line; a key that confirms an input method candidate never sends. Sending saves the text in the outbox and
 * never waits for the network, and texts sent in a row leave in that order. Escape leaves a reply or an edit; pasted
 * files go to the preview, and with an empty field the microphone records a voice message. The emoji panel takes
 * the keyboard's place under the field, which keeps its focus and caret.
 */
export const Composer = (props: ComposerProps) => {
  const { roomId, members, me, admin, onQueued, composerMode, media } = props;
  const picker = useMentionPicker(members, me, props.draft, admin);
  const { mode, end } = composerMode;
  const { send, error } = useSendAndDraft(props, picker);
  useAutoHeight(picker.field, picker.text);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    send();
  };
  const shownError = error ?? media.recorder.error;
  const extras = useComposerExtras(roomId, onQueued, media.addFiles);
  return (
    <form onSubmit={submit} className={FORM}>
      {picker.candidates.length > 0 ? (
        <MentionList candidates={picker.candidates} picked={picker.picked} onPick={picker.mention} />
      ) : null}
      {mode ? <ComposerBanner mode={mode} onCancel={end} /> : null}
      {shownError ? <p role="alert" className="px-1 pb-2 text-label text-danger">{shownError}</p> : null}
      <MicNotice interrupted={media.recorder.interrupted} />
      <ComposerRow
        props={props} picker={picker} send={send} extras={extras.extras}
        emoji={{ open: emojiOpen, toggle: () => setEmojiOpen(!emojiOpen) }}
      />
      {emojiOpen ? <div className="h-72 pt-3"><EmojiGrid keepFocus onPick={picker.insert} /></div> : null}
      {media.items.length > 0 ? <Preview {...props} /> : null}
      {extras.dialogs}
    </form>
  );
};
