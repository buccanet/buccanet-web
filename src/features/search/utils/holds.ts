/** Whether a message holds a kind of content, the way the core gathers a room's shared items. Pure. */

import { linkify } from '@/features/chat/utils/linkify';
import type { SharedKind } from '@/sdk/roomTypes';
import type { AttachmentKind, ChatMessage } from '@/sdk/types';

const ATTACHED: Record<'media' | 'files' | 'voice', AttachmentKind[]> = {
  media: ['image', 'video'], files: ['file', 'audio'], voice: ['voice'],
};

export const holds = (message: ChatMessage, kind: SharedKind): boolean => {
  if (kind === 'polls') {
    return Boolean(message.poll);
  }
  if (kind === 'links') {
    return Boolean(message.linkPreview) || linkify(message.text).some((part) => part.kind === 'link');
  }
  return (message.attachments ?? []).some((attachment) => ATTACHED[kind].includes(attachment.kind));
};
