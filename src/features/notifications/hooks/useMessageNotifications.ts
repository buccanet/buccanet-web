import { useEffect } from 'react';
import { useNavigate, type NavigateFunction } from 'react-router';

import { queueText } from '@/features/chat/actions';

import { roomName } from '@/features/chat/utils/roomName';
import { messageGist } from '@/features/chat/utils/messageGist';
import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage, ClientEvent, RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { notificationStrings as t } from '../constants/notificationStrings';
import { closeNotification, showNotification } from '../utils/notifier';

type Content = { title: string; body: string };

/** The person reads this room now: its page is in sight and open on it. */
const readingNow = (roomId: string): boolean =>
  document.visibilityState === 'visible' && window.location.pathname.startsWith(`/chat/${roomId}`);

/** What a notification says: the sender and the text, or only that a message came for a locked room. */
const contentOf = (message: ChatMessage, room: RoomInfo | undefined, me: string): Content => {
  const title = room ? roomName(room) : message.authorName;
  if (room?.locked) {
    return { title, body: t.newMessage };
  }
  const gist = messageGist(message, me);
  return { title, body: room?.peer ? gist : `${message.authorName}: ${gist}` };
};

type Reaction = Extract<ClientEvent, { type: 'reactionReceived' }>;

const roomOf = (session: DeviceSession, roomId: string): RoomInfo | undefined =>
  session.getSnapshot().rooms.find((candidate) => candidate.roomId === roomId);

const notifyMessage = async (session: DeviceSession, message: ChatMessage, open: (roomId: string) => void) => {
  if (readingNow(message.roomId) || !(await session.requireClient().notifies(message))) {
    return;
  }
  const room = roomOf(session, message.roomId);
  const content = contentOf(message, room, session.getSnapshot().me?.deviceId ?? '');
  void showNotification({ ...content, tag: message.roomId, roomId: message.roomId, replyable: !room?.locked }, open);
};

/** A reaction to the person's message, which the core raises only in a room that notifies it. */
const notifyReaction = (session: DeviceSession, reaction: Reaction, open: (roomId: string) => void) => {
  if (readingNow(reaction.roomId)) {
    return;
  }
  const room = roomOf(session, reaction.roomId);
  const title = room ? roomName(room) : reaction.name;
  const body = room?.locked ? t.newReaction : t.reacted(reaction.name, reaction.emoji, reaction.excerpt);
  const tag = `reaction-${reaction.roomId}`;
  void showNotification({ title, body, tag, roomId: reaction.roomId, replyable: false }, open);
};

/** What the service worker passes back: a reply typed in a notification, or a tap that opens a room. */
type WorkerNote =
  | { type: 'notification-reply'; roomId: string; text: string }
  | { type: 'notification-open'; roomId: string };

/** Sends the replies typed in notifications and opens the rooms tapped, as the service worker passes them on. */
const useNotificationReplies = (session: DeviceSession, navigate: NavigateFunction): void => {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) {
      return undefined;
    }
    const onNote = (event: MessageEvent<WorkerNote>) => {
      const note = event.data;
      if (note.type === 'notification-reply' && note.text.trim()) {
        void queueText(session, note.roomId, note.text);
      } else if (note.type === 'notification-open') {
        void navigate(`/chat/${note.roomId}`);
      }
    };
    navigator.serviceWorker.addEventListener('message', onNote);
    return () => navigator.serviceWorker.removeEventListener('message', onNote);
  }, [session, navigate]);
};

/**
 * One notification per room while the page is open, replaced as messages and reactions to the person's messages
 * arrive; the core decides with `notifies` and raises reactions only where they notify.
 * A room read on any device of the person takes its notification away, a tap opens the room, and a reply typed in
 * a message's notification is sent from the page.
 */
export const useMessageNotifications = (): void => {
  const session = useSession();
  const navigate = useNavigate();
  useEffect(() => {
    if (!('Notification' in window)) {
      return undefined;
    }
    const open = (roomId: string) => void navigate(`/chat/${roomId}`);
    return session.listen((event) => {
      if (Notification.permission !== 'granted') {
        return;
      }
      if (event.type === 'message') {
        void notifyMessage(session, event.message, open);
      } else if (event.type === 'reactionReceived') {
        notifyReaction(session, event, open);
      } else if (event.type === 'roomUpdated' && event.room.unread === 0) {
        void closeNotification(event.room.roomId);
      }
    });
  }, [session, navigate]);
  useNotificationReplies(session, navigate);
};
