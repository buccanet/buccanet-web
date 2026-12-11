import { useEffect, useState } from 'react';

import { linkify } from '@/features/chat/utils/linkify';
import type { SharedKind } from '@/sdk/roomTypes';
import type { AttachmentView, ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { sharedInRoom } from '../api/roomDetails';

/** An attachment the room shared, with the message that carried it. */
export interface SharedAttachment {
  message: ChatMessage;
  attachment: AttachmentView;
}

/** A link the room shared, with the message that carried it. */
export interface SharedLink {
  message: ChatMessage;
  href: string;
  text: string;
}

export interface SharedItems {
  media: SharedAttachment[];
  files: SharedAttachment[];
  voice: SharedAttachment[];
  links: SharedLink[];
}

const KINDS: Record<keyof SharedItems, AttachmentView['kind'][]> = {
  media: ['image', 'video'], files: ['file', 'audio'], voice: ['voice'], links: [],
};

const attachmentsOf = (messages: ChatMessage[], tab: keyof SharedItems): SharedAttachment[] =>
  messages.flatMap((message) => (message.attachments ?? [])
    .filter((attachment) => KINDS[tab].includes(attachment.kind))
    .map((attachment) => ({ message, attachment })));

const linksOf = (messages: ChatMessage[]): SharedLink[] =>
  messages.flatMap((message) => linkify(message.text).flatMap((part) =>
    (part.kind === 'link' ? [{ message, href: part.href, text: part.text }] : [])));

/** What each list of messages the core gathered holds, newest first, as the tabs show it. Pure. */
export const sharedIn = (lists: Record<keyof SharedItems, ChatMessage[]>): SharedItems => ({
  media: attachmentsOf(lists.media, 'media'),
  files: attachmentsOf(lists.files, 'files'),
  voice: attachmentsOf(lists.voice, 'voice'),
  links: linksOf(lists.links),
});

/** Everything the room shared, gathered by the core across its whole history, read once when the details open. */
export const useSharedItems = (roomId: string): SharedItems | null => {
  const session = useSession();
  const [items, setItems] = useState<SharedItems | null>(null);
  useEffect(() => {
    const read = (kind: SharedKind) => sharedInRoom(session, roomId, kind);
    void Promise.all([read('media'), read('files'), read('voice'), read('links')])
      .then(([media, files, voice, links]) => setItems(sharedIn({ media, files, voice, links })));
  }, [session, roomId]);
  return items;
};
