import { Archive } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { formatCount } from '@/i18n/catalog';

import { roomListStrings as t } from '../constants/roomListStrings';

/** The way into the archive at the top of the list, with how many rooms it holds. */
export const ArchivedEntry = ({ count, onOpen }: { count: number; onOpen: () => void }) => (
  <button
    type="button" onClick={onOpen} aria-label={t.archivedCount(count)}
    className="flex w-full items-center gap-3 px-4 py-2 text-start transition hover:bg-raised active:bg-line"
  >
    <span className="grid size-11 place-items-center text-muted"><Icon icon={Archive} /></span>
    <span className="min-w-0 flex-1 text-body font-medium">{t.archived}</span>
    <span className="text-caption text-muted">{formatCount(count)}</span>
  </button>
);
