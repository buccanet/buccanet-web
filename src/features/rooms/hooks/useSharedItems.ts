import { useEffect, useState } from 'react';

import { readPage } from '@/features/chat/actions';
import { linkify } from '@/features/chat/utils/linkify';
import type { AttachmentView, ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

/** How far back the details read the room's history for what it shared. */
const READ_BACK = 300;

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
  links: SharedLink[];
  files: SharedAttachment[];
}

/** What the room's messages shared, newest first: photos and videos, links, and files. Pure. */
export const sharedIn = (messages: ChatMessage[]): SharedItems => {
  const shown = messages.filter((message) => !message.deleted).reverse();
  const attachments = shown.flatMap((message) =>
    (message.attachments ?? []).map((attachment) => ({ message, attachment })));
  return {
    media: attachments.filter(({ attachment }) => attachment.kind === 'image' || attachment.kind === 'video'),
    files: attachments.filter(({ attachment }) => attachment.kind === 'file' || attachment.kind === 'audio'),
    links: shown.flatMap((message) => linkify(message.text).flatMap((part) =>
      (part.kind === 'link' ? [{ message, href: part.href, text: part.text }] : []))),
  };
};

/** The shared items of the room's latest messages, read once when the details open. */
export const useSharedItems = (roomId: string): SharedItems | null => {
  const session = useSession();
  const [items, setItems] = useState<SharedItems | null>(null);
  useEffect(() => {
    void readPage(session, roomId, undefined, READ_BACK).then((page) => setItems(sharedIn(page.messages)));
  }, [session, roomId]);
  return items;
};
