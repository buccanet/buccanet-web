import { useState } from 'react';

import type { ChatMessage, MemberInfo, RoomInfo } from '@/sdk/types';

/** A message that names the person, names everyone or answers one of the person's messages, as the core counts. */
export const mentionsPerson = (message: ChatMessage, members: MemberInfo[], messages: ChatMessage[]): boolean => {
  if (message.own) {
    return false;
  }
  const own = new Set(members.filter((member) => member.own).map((member) => member.deviceId));
  const answersOwn = Boolean(message.replyTo && messages.some((held) => held.id === message.replyTo?.id && held.own));
  return Boolean(message.mentionsAll) || message.mentions.some((id) => own.has(id)) || answersOwn;
};

/**
 * The unread mentions a room held when it opened, which a button walks through: the first the core named, then
 * each later one the loaded history shows, until all were seen.
 */
export const useMentionJumps = (room: RoomInfo, messages: ChatMessage[], jumpTo: (id: string) => void) => {
  const [atOpen] = useState(() => ({
    first: room.firstUnreadMention ?? null, count: room.unreadMentions, readSeq: room.readSeq,
  }));
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const later = messages
    .filter((message) => message.seq > atOpen.readSeq && mentionsPerson(message, room.members, messages))
    .map((message) => message.id);
  const order = atOpen.first ? [atOpen.first, ...later.filter((id) => id !== atOpen.first)] : later;
  const next = order.find((id) => !seen.has(id));
  const left = Math.max(0, atOpen.count - seen.size);
  const jump = () => {
    if (next) {
      setSeen((held) => new Set(held).add(next));
      jumpTo(next);
    }
  };
  return { left: next ? left : 0, jump };
};
