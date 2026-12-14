import { Settings2 } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { useRovingRadio } from '@/components/ui/useRovingRadio';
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

interface Chip {
  filter: RoomFilter;
  label: string;
}

type FilterChipsProps = { chips: Chip[] } & Pick<RoomFiltersProps, 'filter' | 'onFilter'>;

/** The filter chips as one radio group: one tab stop, the arrow keys move the filter. */
const FilterChips = ({ chips, filter, onFilter }: FilterChipsProps) => {
  const current = chips.findIndex((chip) => sameFilter(chip.filter, filter));
  const { group, itemProps } = useRovingRadio(chips.length, current, (index) => {
    const chip = chips[index];
    if (chip) {
      onFilter(chip.filter);
    }
  });
  return (
    <div ref={group} role="radiogroup" aria-label={t.filters} className="flex gap-2">
      {chips.map((chip, index) => {
        const on = sameFilter(chip.filter, filter);
        return (
          <button
            key={chip.filter.kind === 'list' ? chip.filter.id : chip.filter.kind} type="button" role="radio"
            aria-checked={on} {...itemProps(index)} className={chipClass(on)} onClick={() => onFilter(chip.filter)}
          >
            {chip.label}
          </button>
        );
      })}
    </div>
  );
};

/**
 * The chips under the search field: All, Unread, Groups and each of the person's lists, one tab stop moved through
 * with the arrow keys, then the lists' settings.
 */
export const RoomFilters = ({ filter, onFilter, onManageLists }: RoomFiltersProps) => {
  const { lists } = useBuccanet();
  const chips: Chip[] = [
    { filter: { kind: 'all' }, label: t.all },
    { filter: { kind: 'unread' }, label: t.unread },
    { filter: { kind: 'groups' }, label: t.groups },
    ...lists.map((list) => ({ filter: { kind: 'list', id: list.id } as RoomFilter, label: list.name })),
  ];
  return (
    <div className={ROW}>
      <FilterChips chips={chips} filter={filter} onFilter={onFilter} />
      <button type="button" className={chipClass(false)} onClick={onManageLists}>
        <Icon icon={Settings2} size="0.875rem" />
        {t.manageLists}
      </button>
    </div>
  );
};
