import { Check, CheckCheck, CircleAlert, Clock } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import type { Delivery } from '@/sdk/types';

import { conversationStrings } from '../../constants/conversationStrings';

const LOOK: Record<Delivery, { icon: typeof Check; className: string }> = {
  pending: { icon: Clock, className: 'text-muted' },
  sent: { icon: Check, className: 'text-muted' },
  delivered: { icon: CheckCheck, className: 'text-muted' },
  read: { icon: CheckCheck, className: 'text-accent-fg' },
  failed: { icon: CircleAlert, className: 'text-danger' },
};

/**
 * How far a message of the person got, in a slot of one width for every state, so a tick that moves on never
 * changes the width of the bubble.
 */
export const DeliveryTick = ({ delivery }: { delivery: Delivery }) => {
  const { icon, className } = LOOK[delivery];
  const label = conversationStrings.delivery[delivery];
  return (
    <span role="img" aria-label={label} title={label} className={`inline-grid size-4 place-items-center ${className}`}>
      <Icon icon={icon} size="1rem" />
    </span>
  );
};
