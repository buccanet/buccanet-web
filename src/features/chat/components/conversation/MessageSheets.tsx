import { useMemo } from 'react';

import { Snackbar } from '@/components/ui/Snackbar';
import { PollQuestionDialog } from '@/features/gatherings/components/PollQuestionDialog';
import { MediaViewer } from '@/features/media/components/MediaViewer';
import { ReportDialog } from '@/features/report/components/ReportDialog';
import { messageTarget } from '@/features/report/utils/reportTarget';
import type { ChatMessage, MemberInfo } from '@/sdk/types';

import { messageStrings } from '../../constants/messageStrings';
import { useDeletableForEveryone, type BulkActions } from '../../hooks/useBulkActions';
import type { MessageInteractions } from '../../hooks/useMessageInteractions';
import type { MessageSheet } from '../../hooks/useMessageSheets';
import { launchReaction } from '../../utils/reactionFlight';
import { DeleteDialog } from './DeleteDialog';
import { EmojiPicker } from './EmojiPicker';
import { ForwardSheet } from './ForwardSheet';
import { InfoSheet } from './InfoSheet';
import { MessageMenu } from './MessageMenu';
import { PinDialog } from './PinDialog';
import { ReactionsSheet } from './ReactionsSheet';

/** The undo window of a deletion for the person. */
const UNDO_MS = 5000;

interface MessageSheetsProps {
  state: MessageInteractions;
  bulk: BulkActions;
  /** The messages as they stand now, so an open sheet follows their changes. */
  messages: ChatMessage[];
  members: MemberInfo[];
  me: string;
}

type DeleteSheetProps = { messages: ChatMessage[] } & Pick<MessageSheetsProps, 'state' | 'bulk'>;

const DeleteSheet = ({ messages, state, bulk }: DeleteSheetProps) => {
  const forEveryone = useDeletableForEveryone(messages);
  if (forEveryone === null) {
    return null;
  }
  const done = () => {
    state.setSheet(null);
    state.selection.stop();
  };
  return (
    <DeleteDialog
      count={messages.length} forEveryone={forEveryone} onClose={done}
      onDeleteForMe={() => state.deleteForMe(messages)} onDeleteForEveryone={() => bulk.deleteForEveryone(messages)}
    />
  );
};

/** The emoji the person reacted with to a message, if any. */
const mineOf = (message: ChatMessage): string | undefined =>
  message.reactions?.find((reaction) => reaction.mine)?.emoji;

interface EmojiSheetProps {
  message: ChatMessage;
  anchor: DOMRect;
  state: MessageInteractions;
}

/** Reacts with an emoji picked on screen, which flies to its pill unless it takes the person's reaction back. */
const reactFrom = (state: MessageInteractions, message: ChatMessage, emoji: string, from: DOMRect) => {
  if (emoji !== mineOf(message)) {
    launchReaction(message.id, emoji, from);
  }
  state.interactions.react(message, emoji);
};

const EmojiSheet = ({ message, anchor, state }: EmojiSheetProps) => {
  const pick = (emoji: string, from: DOMRect) => {
    state.setSheet(null);
    reactFrom(state, message, emoji, from);
  };
  return <EmojiPicker anchor={anchor} mine={mineOf(message)} onPick={pick} onClose={() => state.setSheet(null)} />;
};

const ReactionsOf = ({ message, state }: { message: ChatMessage; state: MessageInteractions }) => {
  const removeMine = () => {
    const mine = mineOf(message);
    if (mine) {
      state.interactions.react(message, mine);
    }
  };
  return <ReactionsSheet message={message} onRemoveMine={removeMine} onClose={() => state.setSheet(null)} />;
};

interface RoomMediaProps {
  messages: ChatMessage[];
  attachmentId: string;
  onClose: () => void;
}

/** The viewer over every photo and video the conversation holds, opened on one. */
const RoomMedia = ({ messages, attachmentId, onClose }: RoomMediaProps) => {
  const items = messages.filter((message) => !message.deleted).flatMap((message) => (message.attachments ?? [])
    .filter((attachment) => attachment.kind === 'image' || attachment.kind === 'video')
    .map((attachment) => ({ message, attachment })));
  const [first, ...rest] = items;
  return first ? <MediaViewer items={[first, ...rest]} startId={attachmentId} onClose={onClose} /> : null;
};

/** The question of a poll the person asked, to change within the edit window. */
const PollQuestionOf = ({ message, state }: { message: ChatMessage; state: MessageInteractions }) =>
  (message.poll ? (
    <PollQuestionDialog
      message={message} question={message.poll.question} onChanged={state.interactions.showChanged}
      onClose={() => state.setSheet(null)}
    />
  ) : null);

/** The sheet open over the conversation, with the message it is about as it stands now. */
const OpenSheet = ({ sheet, props }: { sheet: MessageSheet; props: MessageSheetsProps }) => {
  const { state, bulk, members, me } = props;
  const close = () => state.setSheet(null);
  const current = (message: ChatMessage) => props.messages.find((held) => held.id === message.id) ?? message;
  const ownPerson = members.find((member) => member.deviceId === me)?.personId ?? null;
  switch (sheet.kind) {
    case 'menu':
      return (
        <MessageMenu
          message={current(sheet.message)} actions={sheet.actions} anchor={sheet.anchor} onClose={close}
          reportable={messageTarget(sheet.message, members, ownPerson) !== null}
          onReact={(emoji, from) => reactFrom(state, current(sheet.message), emoji, from)}
          onAction={(action) => state.run(action, sheet.message, sheet.anchor)}
        />
      );
    case 'emoji':
      return <EmojiSheet message={current(sheet.message)} anchor={sheet.anchor} state={state} />;
    case 'reactions':
      return <ReactionsOf message={current(sheet.message)} state={state} />;
    case 'info':
      return <InfoSheet message={current(sheet.message)} onClose={close} />;
    case 'forward': {
      const send = async (roomIds: string[]) => {
        await bulk.forward(sheet.messages, roomIds);
        close();
        state.selection.stop();
      };
      return <ForwardSheet onSend={send} onClose={close} />;
    }
    case 'delete':
      return <DeleteSheet messages={sheet.messages} state={state} bulk={bulk} />;
    case 'pin':
      return <PinDialog onPin={(durationMs) => bulk.pin(sheet.message, durationMs)} onClose={close} />;
    case 'pollQuestion':
      return <PollQuestionOf message={sheet.message} state={state} />;
    case 'viewer':
      return <RoomMedia messages={props.messages} attachmentId={sheet.attachmentId} onClose={close} />;
  }
};

/** Every surface over a conversation: the open sheet, the report of a message, and the Undo of a deletion. */
export const MessageSheets = (props: MessageSheetsProps) => {
  const { state } = props;
  const undoText = useMemo(() => {
    const count = state.undo?.messages.length ?? 0;
    return count > 1 ? messageStrings.deletedForMeMany(count) : messageStrings.deletedForMe;
  }, [state.undo]);
  return (
    <>
      {state.sheet ? <OpenSheet sheet={state.sheet} props={props} /> : null}
      {state.report ? <ReportDialog target={state.report} onClose={state.closeReport} /> : null}
      {state.undo ? (
        <Snackbar
          text={undoText} actionLabel={messageStrings.undo} onAction={state.undoDelete} onClose={state.closeUndo}
          durationMs={UNDO_MS}
        />
      ) : null}
    </>
  );
};
