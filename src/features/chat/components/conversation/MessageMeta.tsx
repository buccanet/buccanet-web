import { formatClock } from '@/i18n/dates';
import type { ChatMessage } from '@/sdk/types';

import { conversationStrings } from '../../constants/conversationStrings';
import { DeliveryTick } from './DeliveryTick';

/** A message's time, whether it was shared, and for the person's own message its tick. */
export const MessageMeta = ({ message }: { message: ChatMessage }) => {
  const time = formatClock(new Date(message.at));
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap text-caption text-muted">
      {message.shared ? <span>{conversationStrings.shared} ·</span> : null}
      <time dateTime={message.at} title={conversationStrings.sentAt(time)}>{time}</time>
      {message.delivery ? <DeliveryTick delivery={message.delivery} /> : null}
    </span>
  );
};
