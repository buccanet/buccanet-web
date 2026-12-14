import { useState, type Ref } from 'react';
import { CalendarDays, ChevronDown, ChevronUp, X } from 'lucide-react';

import { IconButton } from '@/components/ui/IconButton';
import { SearchField } from '@/components/ui/SearchField';

import { searchStrings as t } from '../constants/searchStrings';
import { useRoomSearch } from '../hooks/useRoomSearch';
import { DateJumpDialog } from './DateJumpDialog';

interface RoomSearchBarProps {
  roomId: string;
  jumpTo: (messageId: string) => void;
  onClose: () => void;
  /** The field, which the search shortcut focuses again while the bar is open. */
  field?: Ref<HTMLInputElement>;
}

const positionText = (query: string, index: number, count: number): string => {
  if (!query.trim()) {
    return '';
  }
  return count > 0 ? t.position(index + 1, count) : t.noMatch;
};

/**
 * In place of the room's header while the person searches it: the field, where they are among the matches, the
 * steps to older and newer ones, and the jump to a date.
 */
export const RoomSearchBar = ({ roomId, jumpTo, onClose, field }: RoomSearchBarProps) => {
  const search = useRoomSearch(roomId, jumpTo);
  const [dating, setDating] = useState(false);
  const count = search.hits.length;
  return (
    <header className="flex items-center gap-1 border-b border-line bg-surface px-2 py-1">
      <IconButton icon={X} label={t.close} onClick={onClose} />
      <SearchField
        ref={field} label={t.roomField} value={search.query} onChange={search.setQuery} className="min-w-0 flex-1"
        autoFocus
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            (event.shiftKey ? search.newer : search.older)();
          } else if (event.key === 'Escape') {
            onClose();
          }
        }}
      />
      <span aria-live="polite" className="shrink-0 px-2 text-caption tabular-nums text-muted">
        {positionText(search.query, search.index, count)}
      </span>
      <IconButton icon={ChevronUp} label={t.previous} disabled={search.index <= 0} onClick={search.older} />
      <IconButton icon={ChevronDown} label={t.next} disabled={search.index >= count - 1} onClick={search.newer} />
      <IconButton icon={CalendarDays} label={t.jumpToDate} onClick={() => setDating(true)} />
      {dating ? <DateJumpDialog roomId={roomId} jumpTo={jumpTo} onClose={() => setDating(false)} /> : null}
    </header>
  );
};
