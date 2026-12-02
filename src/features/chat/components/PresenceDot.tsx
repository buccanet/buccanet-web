import type { Presence } from '@/sdk/types';

const LOOK: Record<Presence, { className: string; label: string }> = {
  online: { className: 'bg-signal', label: 'online' },
  away: { className: 'bg-warn', label: 'away' },
  working: { className: 'bg-agent animate-pulse', label: 'working' },
  offline: { className: 'border border-chalk-2', label: 'offline' },
};

/** A member's presence as a small dot, named for screen readers. */
export const PresenceDot = ({ presence }: { presence: Presence }) => (
  <span role="img" aria-label={LOOK[presence].label} title={LOOK[presence].label} className={`inline-block size-2 shrink-0 rounded-full ${LOOK[presence].className}`} />
);
