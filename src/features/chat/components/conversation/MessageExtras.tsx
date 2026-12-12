import { ContactCardBubble } from '@/features/contacts/components/ContactCardBubble';
import { EventBubble } from '@/features/gatherings/components/EventBubble';
import { PollBubble } from '@/features/gatherings/components/PollBubble';
import { MediaAttachments } from '@/features/media/components/MediaAttachments';
import type { ChatMessage } from '@/sdk/types';

import { useInteractions } from '../../hooks/useInteractions';

/** What a message carries besides its text: attachments, a poll, an event or a contact card. */
export const MessageExtras = ({ message }: { message: ChatMessage }) => {
  const interactions = useInteractions();
  const changed = interactions?.showChanged ?? (() => undefined);
  if (message.poll) {
    return <PollBubble message={message} poll={message.poll} onChanged={changed} />;
  }
  if (message.contact) {
    return <ContactCardBubble message={message} contact={message.contact} />;
  }
  if (message.event) {
    return <EventBubble message={message} event={message.event} onChanged={changed} />;
  }
  if (!message.attachments?.length) {
    return null;
  }
  return (
    <MediaAttachments
      message={message}
      onOpen={interactions ? (attachment) => interactions.openMedia(message, attachment.id) : undefined}
    />
  );
};
