import type { MemberInfo } from '@/sdk/types';

import { conversationStrings } from '../constants/conversationStrings';

interface MentionListProps {
  candidates: MemberInfo[];
  picked: number;
  onPick: (member: MemberInfo) => void;
}

/** The members an `@` can name, above the message field. */
export const MentionList = ({ candidates, picked, onPick }: MentionListProps) => (
  <ul role="listbox" aria-label={conversationStrings.mentionList} className="absolute bottom-full start-3 mb-1 w-64 overflow-hidden rounded-control border border-line bg-surface py-1">
    {candidates.map((member, index) => (
      <li key={member.deviceId} role="option" aria-selected={index === picked}>
        <button
          type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => onPick(member)}
          className={`w-full truncate px-3 py-2 text-start text-label ${index === picked ? 'bg-raised text-fg' : 'text-muted'}`}
        >
          @{member.name}
          <span className="text-caption text-muted"> · {member.kind === 'agent' ? conversationStrings.agent : conversationStrings.person}</span>
        </button>
      </li>
    ))}
  </ul>
);
