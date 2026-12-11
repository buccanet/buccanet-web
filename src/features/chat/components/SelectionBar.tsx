import { Copy, Forward, Star, Trash2, X } from 'lucide-react';

import { IconButton } from '@/components/ui/IconButton';
import type { ChatMessage } from '@/sdk/types';

import { messageStrings } from '../constants/messageStrings';
import { inOrder } from '../hooks/useMessageSheets';

interface SelectionBarProps {
  selected: ReadonlyMap<string, ChatMessage>;
  onEnd: () => void;
  onCopy: (messages: ChatMessage[]) => void;
  onForward: (messages: ChatMessage[]) => void;
  onStar: (messages: ChatMessage[]) => void;
  onDelete: (messages: ChatMessage[]) => void;
}

/**
 * The header while the person picks messages: how many, and what to do with them. Each action acts only on the
 * messages that allow it.
 */
export const SelectionBar = ({ selected, onEnd, onCopy, onForward, onStar, onDelete }: SelectionBarProps) => {
  const messages = inOrder(selected.values());
  const none = messages.length === 0;
  return (
    <header className="flex items-center gap-1 border-b border-line bg-raised px-2 py-1">
      <IconButton icon={X} label={messageStrings.endSelection} onClick={onEnd} />
      <h1 aria-live="polite" className="min-w-0 flex-1 truncate px-1 text-body font-semibold">
        {messageStrings.selected(messages.length)}
      </h1>
      <IconButton icon={Copy} label={messageStrings.copy} disabled={none} onClick={() => onCopy(messages)} />
      <IconButton icon={Forward} label={messageStrings.forward} disabled={none} onClick={() => onForward(messages)} />
      <IconButton icon={Star} label={messageStrings.star} disabled={none} onClick={() => onStar(messages)} />
      <IconButton icon={Trash2} label={messageStrings.delete} disabled={none} onClick={() => onDelete(messages)} />
    </header>
  );
};
