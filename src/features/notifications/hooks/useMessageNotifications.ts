import { useEffect } from 'react';
import { useNavigate } from 'react-router';

import { roomName } from '@/features/chat/utils/roomName';
import { messageGist } from '@/features/chat/utils/messageGist';
import type { DeviceSession } from '@/sdk/session';
import type { ChatMessage, ClientEvent, RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { notificationStrings as t } from '../constants/notificationStrings';

/** The notification shown for each room, which the next message of the room replaces. */
const shown = new Map<string, Notification>();

type Content = { title: string; body: string };

/** The person reads this room now: its page is in sight and open on it. */
const readingNow = (roomId: string): boolean =>
  document.visibilityState === 'visible' && window.location.pathname.startsWith(`/chat/${roomId}`);

/** What a notification says: the sender and the text, or only that a message came for a locked room. */
const contentOf = (message: ChatMessage, room: RoomInfo | undefined): Content => {
  const title = room ? roomName(room) : message.authorName;
  if (room?.locked) {
    return { title, body: t.newMessage };
  }
  const gist = messageGist(message);
  return { title, body: room?.peer ? gist : `${message.authorName}: ${gist}` };
};

type Reaction = Extract<ClientEvent, { type: 'reactionReceived' }>;

const roomOf = (session: DeviceSession, roomId: string): RoomInfo | undefined =>
  session.getSnapshot().rooms.find((candidate) => candidate.roomId === roomId);

/**
 * Shows a notification in place of the one of the same tag, opening the room on a tap: the room's id for its
 * messages, which reading the room takes away, and a tag of its own for reactions to the person's messages.
 */
const show = (roomId: string, tag: string, content: Content, open: (roomId: string) => void) => {
  shown.get(tag)?.close();
  const notification = new Notification(content.title, { body: content.body, tag, icon: '/favicon.png' });
  notification.onclick = () => {
    window.focus();
    open(roomId);
    notification.close();
  };
  shown.set(tag, notification);
};

const notifyMessage = async (session: DeviceSession, message: ChatMessage, open: (roomId: string) => void) => {
  if (readingNow(message.roomId) || !(await session.requireClient().notifies(message))) {
    return;
  }
  show(message.roomId, message.roomId, contentOf(message, roomOf(session, message.roomId)), open);
};

/** A reaction to the person's message, which the core raises only in a room that notifies it. */
const notifyReaction = (session: DeviceSession, reaction: Reaction, open: (roomId: string) => void) => {
  if (readingNow(reaction.roomId)) {
    return;
  }
  const room = roomOf(session, reaction.roomId);
  const title = room ? roomName(room) : reaction.name;
  const body = room?.locked ? t.newReaction : t.reacted(reaction.name, reaction.emoji, reaction.excerpt);
  show(reaction.roomId, `reaction-${reaction.roomId}`, { title, body }, open);
};

/**
 * One notification per room while the page is open, replaced as messages and reactions to the person's messages
 * arrive; the core decides with `notifies` and raises reactions only where they notify.
 * A room read on any device of the person takes its notification away, and a tap opens the room.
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
        shown.get(event.room.roomId)?.close();
        shown.delete(event.room.roomId);
      }
    });
  }, [session, navigate]);
};
