import { Settings2 } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { useBuccanet } from '@/sdk/useBuccanet';

import { roomListStrings as t } from '../constants/roomListStrings';
import { sameFilter, type RoomFilter } from '../utils/roomFilter';

interface RoomFiltersProps {
  filter: RoomFilter;
  onFilter: (filter: RoomFilter) => void;
  onManageLists: () => void;
}

/** The row scrolls sideways; on a touch screen it leaves room above the chips for their touch zones. */
const ROW = 'scroll-thin flex gap-2 overflow-x-auto px-4 pb-2 pointer-coarse:pt-1.5';

const chipClass = (on: boolean): string => [
  'tap-zone inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-3 text-label transition',
  on ? 'border-accent-fg bg-accent/15 text-fg' : 'border-line text-muted hover:text-fg active:bg-raised',
].join(' ');

/** The chips under the search field: All, Unread, Groups and each of the person's lists, then the lists' settings. */
export const RoomFilters = ({ filter, onFilter, onManageLists }: RoomFiltersProps) => {
  const { lists } = useBuccanet();
  const chips: { filter: RoomFilter; label: string }[] = [
    { filter: { kind: 'all' }, label: t.all },
    { filter: { kind: 'unread' }, label: t.unread },
    { filter: { kind: 'groups' }, label: t.groups },
    ...lists.map((list) => ({ filter: { kind: 'list', id: list.id } as RoomFilter, label: list.name })),
  ];
  return (
    <div role="radiogroup" aria-label={t.filters} className={ROW}>
      {chips.map((chip) => {
        const on = sameFilter(chip.filter, filter);
        return (
          <button
            key={chip.filter.kind === 'list' ? chip.filter.id : chip.filter.kind} type="button" role="radio"
            aria-checked={on} className={chipClass(on)} onClick={() => onFilter(chip.filter)}
          >
            {chip.label}
          </button>
        );
      })}
      <button type="button" className={chipClass(false)} onClick={onManageLists}>
        <Icon icon={Settings2} size="0.875rem" />
        {t.manageLists}
      </button>
    </div>
  );
};
