import { AtSign } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';

import { messageStrings } from '../../constants/messageStrings';

const BUTTON = 'enter-overlay absolute end-4 bottom-28 z-10 flex h-11 items-center gap-1 rounded-full bg-accent px-3 '
  + 'text-label font-semibold text-on-accent shadow-overlay transition active:brightness-90';

/** The way to the next unread mention of the person, with how many remain. */
export const MentionJump = ({ left, onJump }: { left: number; onJump: () => void }) => (
  <button type="button" onClick={onJump} aria-label={messageStrings.nextMention(left)} className={BUTTON}>
    <Icon icon={AtSign} />
    <span className="tabular-nums">{left}</span>
  </button>
);
