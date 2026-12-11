import type { Presence } from '@/sdk/types';

import { roomDialogStrings } from '../constants/roomDialogStrings';

const LOOK: Record<Presence, string> = {
  online: 'bg-accent-fg',
  away: 'bg-warn',
  working: 'bg-agent animate-pulse',
  offline: 'border border-muted',
};

/** A member's presence as a small dot, named for screen readers. */
export const PresenceDot = ({ presence }: { presence: Presence }) => (
  <span
    role="img" aria-label={roomDialogStrings.presence[presence]} title={roomDialogStrings.presence[presence]}
    className={`inline-block size-2 shrink-0 rounded-full ${LOOK[presence]}`}
  />
);
