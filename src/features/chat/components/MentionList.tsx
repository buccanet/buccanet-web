import type { MemberInfo } from '@/sdk/types';

import { conversationStrings } from '../constants/conversationStrings';
import { EVERYONE } from '../utils/mentionQuery';

interface MentionListProps {
  candidates: MemberInfo[];
  picked: number;
  onPick: (member: MemberInfo) => void;
}

const LIST = 'absolute bottom-full start-3 mb-1 w-64 overflow-hidden rounded-control border border-line bg-surface '
  + 'py-1';

const optionClass = (picked: boolean): string =>
  `w-full truncate px-3 py-2 text-start text-label ${picked ? 'bg-raised text-fg' : 'text-muted'}`;

const roleOf = (member: MemberInfo): string => {
  if (member.deviceId === EVERYONE.deviceId) {
    return conversationStrings.everyone;
  }
  return member.kind === 'agent' ? conversationStrings.agent : conversationStrings.person;
};

/** The members an `@` can name, above the message field, with `@all` first for an admin. */
export const MentionList = ({ candidates, picked, onPick }: MentionListProps) => (
  <ul role="listbox" aria-label={conversationStrings.mentionList} className={LIST}>
    {candidates.map((member, index) => (
      <li key={member.deviceId} role="option" aria-selected={index === picked}>
        <button
          type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => onPick(member)}
          className={optionClass(index === picked)}
        >
          @{member.name}
          <span className="text-caption text-muted"> · {roleOf(member)}</span>
        </button>
      </li>
    ))}
  </ul>
);
