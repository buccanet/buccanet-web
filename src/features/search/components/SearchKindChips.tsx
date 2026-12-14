import { useRovingRadio } from '@/components/ui/useRovingRadio';
import type { SharedKind } from '@/sdk/roomTypes';

import { searchStrings as t } from '../constants/searchStrings';

const KINDS: { kind: SharedKind | null; label: string }[] = [
  { kind: null, label: t.allKinds }, { kind: 'media', label: t.media }, { kind: 'files', label: t.files },
  { kind: 'links', label: t.links }, { kind: 'voice', label: t.voice }, { kind: 'polls', label: t.polls },
];

/** The row scrolls sideways; on a touch screen it leaves room above and below for the chips' touch zones. */
const ROW = 'scroll-thin flex gap-2 overflow-x-auto px-4 pt-3 pointer-coarse:pt-1.5 pointer-coarse:pb-1.5';

const chipClass = (on: boolean): string => [
  'tap-zone inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-label transition',
  on ? 'border-accent-fg bg-accent/15 text-fg' : 'border-line text-muted hover:text-fg',
].join(' ');

interface SearchKindChipsProps {
  kind: SharedKind | null;
  onKind: (kind: SharedKind | null) => void;
}

/**
 * The kinds of content a search narrows to, keeping its words: with an empty query, a kind lists every message that
 * holds it. The row is one tab stop; the arrow keys move between the kinds.
 */
export const SearchKindChips = ({ kind, onKind }: SearchKindChipsProps) => {
  const current = KINDS.findIndex((entry) => entry.kind === kind);
  const { group, itemProps } = useRovingRadio(KINDS.length, current, (index) => onKind(KINDS[index]?.kind ?? null));
  return (
    <div ref={group} role="radiogroup" aria-label={t.kinds} className={ROW}>
      {KINDS.map((entry, index) => (
        <button
          key={entry.label} type="button" role="radio" aria-checked={kind === entry.kind} {...itemProps(index)}
          className={chipClass(kind === entry.kind)} onClick={() => onKind(entry.kind)}
        >
          {entry.label}
        </button>
      ))}
    </div>
  );
};

