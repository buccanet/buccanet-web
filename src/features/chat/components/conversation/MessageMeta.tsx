import { Pin, Star, Timer } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { formatClock } from '@/i18n/dates';
import { direction } from '@/i18n/locale';
import type { ChatMessage } from '@/sdk/types';

import { conversationStrings } from '../../constants/conversationStrings';
import { messageStrings } from '../../constants/messageStrings';
import { DeliveryTick } from './DeliveryTick';

/**
 * A message's time with what the person should know of it: shared, starred, pinned, edited, and for the person's own
 * message its tick, all in one line that never covers the text.
 */
export const MessageMeta = ({ message }: { message: ChatMessage }) => {
  const time = formatClock(new Date(message.at));
  return (
    <span dir={direction} className="inline-flex items-center gap-1 whitespace-nowrap text-caption text-muted">
      {message.shared ? <span>{conversationStrings.shared} ·</span> : null}
      {message.starred ? (
        <span role="img" aria-label={messageStrings.starred}><Icon icon={Star} size="0.875rem" /></span>
      ) : null}
      {message.pinned ? (
        <span role="img" aria-label={messageStrings.pinned}><Icon icon={Pin} size="0.875rem" /></span>
      ) : null}
      {message.editedAt && !message.deleted ? <span>{messageStrings.edited}</span> : null}
      {message.expiresAtMs ? (
        <span role="img" aria-label={messageStrings.disappears}><Icon icon={Timer} size="0.875rem" /></span>
      ) : null}
      <time dateTime={message.at} title={conversationStrings.sentAt(time)}>{time}</time>
      {message.delivery ? <DeliveryTick delivery={message.delivery} /> : null}
    </span>
  );
};
