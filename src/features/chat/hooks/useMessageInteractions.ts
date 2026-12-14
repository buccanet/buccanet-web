import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import { common } from '@/i18n/common';
import { messageTarget, type ReportTarget } from '@/features/report/utils/reportTarget';
import type { ChatMessage, MemberInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import * as changes from '../api/changes';
import { messageStrings } from '../constants/messageStrings';
import type { ComposerModeState } from './useComposerMode';
import type { Interactions } from './useInteractions';
import { copiedText, useHighlight, useSelection, type MessageSheet, type UndoDelete } from './useMessageSheets';
import type { Timeline } from './useTimeline';

/** What the message menu offers besides reactions. */
export type MenuAction =
  | 'reply' | 'replyPrivately' | 'copy' | 'forward' | 'star' | 'pin' | 'edit' | 'info' | 'delete' | 'select'
  | 'report' | 'moreEmoji';

interface InteractionOptions {
  roomId: string;
  timeline: Timeline;
  members: MemberInfo[];
  me: string;
  composer: ComposerModeState;
  onOpenMember: (deviceId: string) => void;
}

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** Runs a change, showing why it failed in the device's notice. */
const useAttempt = () => {
  const session = useSession();
  return useCallback(async <T>(change: () => Promise<T>): Promise<T | undefined> => {
    try {
      return await change();
    } catch (cause) {
      session.showNotice(messageStrings.changeRefused(messageOf(cause)));
      return undefined;
    }
  }, [session]);
};

/** Reacting, jumping and opening the menu: what every bubble can do. */
const useBubbleCalls = (options: InteractionOptions, setSheet: (sheet: MessageSheet | null) => void) => {
  const { roomId, timeline: { put, jumpTo: load } } = options;
  const session = useSession();
  const attempt = useAttempt();
  const { highlight, glow } = useHighlight();
  const openMenu = useCallback((message: ChatMessage, anchor: DOMRect) => {
    void attempt(() => changes.messageActions(session, roomId, message.id)).then((actions) => {
      if (actions) {
        setSheet({ kind: 'menu', message, anchor, actions });
      }
    });
  }, [attempt, session, roomId, setSheet]);
  const react = useCallback((message: ChatMessage, emoji: string) => {
    const mine = message.reactions?.find((reaction) => reaction.mine)?.emoji;
    void attempt(() => changes.react(session, roomId, message.id, mine === emoji ? '' : emoji)).then((next) => {
      if (next) {
        put(next);
      }
    });
  }, [attempt, session, roomId, put]);
  const jumpTo = useCallback((id: string) => {
    void load(id).then((found) => (found ? glow(id) : session.showNotice(messageStrings.jumpGone)));
  }, [load, glow, session]);
  return { openMenu, react, jumpTo, highlight };
};

/** Deleting for the person only, with the Undo that brings the messages back. */
const useDeleteForMe = (roomId: string, { put, remove }: Timeline) => {
  const session = useSession();
  const attempt = useAttempt();
  const [undo, setUndo] = useState<UndoDelete | null>(null);
  const deleteForMe = useCallback(async (messages: ChatMessage[]) => {
    await attempt(() => Promise.all(messages.map((message) => changes.deleteForMe(session, roomId, message.id))));
    messages.forEach((message) => remove(message.id));
    setUndo({ messages });
  }, [attempt, session, roomId, remove]);
  const undoDelete = useCallback(() => {
    const held = undo?.messages ?? [];
    void attempt(() => Promise.all(held.map((message) => changes.undoDeleteForMe(session, roomId, message.id))))
      .then(() => held.forEach(put));
  }, [undo, attempt, session, roomId, put]);
  return { undo, deleteForMe, undoDelete, closeUndo: useCallback(() => setUndo(null), []) };
};

/** The actions of the message menu, each on one message. */
const useMenuActions = (
  options: InteractionOptions,
  open: (sheet: MessageSheet | null) => void,
  startSelecting: (message: ChatMessage) => void,
) => {
  const { roomId, timeline: { put }, members, me, composer } = options;
  const session = useSession();
  const attempt = useAttempt();
  const [report, setReport] = useState<ReportTarget | null>(null);
  const ownPerson = members.find((member) => member.deviceId === me)?.personId ?? null;
  const navigate = useNavigate();
  const run = useCallback((action: MenuAction, message: ChatMessage, anchor?: DOMRect) => {
    open(null);
    const calls: Record<MenuAction, () => void> = {
      reply: () => composer.reply(message),
      replyPrivately: () => void attempt(() => changes.openPrivateReply(session, roomId, message.id))
        .then((direct) => direct && navigate(`/chat/${direct.roomId}`)),
      edit: () => (message.poll ? open({ kind: 'pollQuestion', message }) : composer.edit(message)),
      copy: () => void navigator.clipboard.writeText(copiedText([message], common.you))
        .then(() => session.showNotice(messageStrings.copied)),
      forward: () => open({ kind: 'forward', messages: [message] }),
      star: () => void attempt(() => changes.setStarred(session, roomId, message.id, !message.starred))
        .then((next) => next && put(next)),
      pin: () => (message.pinned ? void attempt(() => changes.pinMessage(session, roomId, message.id, 0))
        .then((next) => next && put(next)) : open({ kind: 'pin', message })),
      info: () => open({ kind: 'info', message }),
      delete: () => open({ kind: 'delete', messages: [message] }),
      select: () => startSelecting(message),
      report: () => setReport(messageTarget(message, members, ownPerson)),
      moreEmoji: () => anchor && open({ kind: 'emoji', message, anchor }),
    };
    calls[action]();
  }, [open, composer, session, attempt, roomId, put, startSelecting, members, ownPerson, navigate]);
  return { run, report, closeReport: useCallback(() => setReport(null), []) };
};

/**
 * Everything the person does to the messages of one room: the menu and its actions, reactions, replies, edits,
 * jumps, the sheets over the conversation, deleting with Undo, and picking several messages.
 */
export const useMessageInteractions = (options: InteractionOptions) => {
  const [sheet, setSheet] = useState<MessageSheet | null>(null);
  const selection = useSelection();
  const bubbles = useBubbleCalls(options, setSheet);
  const deletion = useDeleteForMe(options.roomId, options.timeline);
  const menu = useMenuActions(options, setSheet, selection.start);
  const { members, composer, onOpenMember, timeline: { put } } = options;
  const { openMenu, react, jumpTo, highlight } = bubbles;
  const { selecting, selected, toggleSelected } = selection;
  const menuFor = sheet?.kind === 'menu' || sheet?.kind === 'emoji' ? sheet.message.id : null;
  const interactions = useMemo<Interactions>(() => ({
    members, openMenu, menuFor, selecting, selected, toggleSelected, react, reply: composer.reply, jumpTo, highlight,
    openReactions: (message) => setSheet({ kind: 'reactions', message }),
    openMember: onOpenMember,
    openMedia: (message, attachmentId) => setSheet({ kind: 'viewer', message, attachmentId }),
    showChanged: put,
  }), [members, openMenu, menuFor, selecting, selected, toggleSelected, react, composer.reply, jumpTo, highlight,
    onOpenMember, put]);
  return { interactions, sheet, setSheet, selection, ...deletion, ...menu };
};

export type MessageInteractions = ReturnType<typeof useMessageInteractions>;
