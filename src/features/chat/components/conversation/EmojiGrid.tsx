import { useDeferredValue, useEffect, useMemo, useState } from 'react';

import { SearchField } from '@/components/ui/SearchField';
import { locale } from '@/i18n/locale';

import { messageStrings } from '../../constants/messageStrings';
import { countEmojiUse, recentEmoji } from '../../utils/recentEmoji';

interface Emoji {
  unicode: string;
  label: string;
  tags?: string[];
  group?: number;
}

/** Emojibase's group of skin tone and hair components, which are no emoji on their own. */
const COMPONENTS = 2;

/** The emoji in the page's language, loaded on first use and kept for the page's life. */
let catalogue: Promise<Emoji[]> | null = null;
const loadEmoji = (): Promise<Emoji[]> => {
  catalogue ??= (locale === 'fr'
    ? import('emojibase-data/fr/compact.json')
    : import('emojibase-data/en/compact.json')
  ).then((module) => (module.default as Emoji[]).filter((emoji) => emoji.group !== undefined
    && emoji.group !== COMPONENTS));
  return catalogue;
};

/** Case and accents aside, as the person types them. */
const folded = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

const matches = (emoji: Emoji, words: string[]): boolean => {
  const haystack = folded([emoji.label, ...(emoji.tags ?? [])].join(' '));
  return words.every((word) => haystack.includes(word));
};

const CHOSEN = 'bg-accent/20 ring-1 ring-accent-fg';
const GRID = 'scroll-thin grid min-h-0 flex-1 grid-cols-[repeat(auto-fill,2.5rem)] content-start gap-1 '
  + 'overflow-y-auto';
const NOTE = 'col-span-full text-caption text-muted';
const CELL = 'grid size-10 place-items-center rounded-small text-title transition hover:bg-raised active:scale-90';

interface EmojiGridProps {
  /** An emoji ringed as the person's current choice, such as its reaction. */
  mine?: string;
  /** Gets the emoji and where it stood on screen. */
  onPick: (emoji: string, from: DOMRect) => void;
  /** Keeps the focus where it is, as in the composer, whose field keeps the caret. */
  keepFocus?: boolean;
}

/** The emoji to show: the search's matches, else the recent ones first and then every emoji. */
const useShown = (query: string) => {
  const [all, setAll] = useState<Emoji[] | null>(null);
  const wanted = useDeferredValue(query);
  useEffect(() => {
    void loadEmoji().then(setAll);
  }, []);
  const shown = useMemo(() => {
    const words = folded(wanted).split(/\s+/).filter(Boolean);
    return (all ?? []).filter((emoji) => words.length === 0 || matches(emoji, words));
  }, [all, wanted]);
  return { all, shown, recent: wanted.trim() ? [] : recentEmoji() };
};

interface CellProps {
  unicode: string;
  label: string;
  on: boolean;
  onPick: (from: DOMRect) => void;
  keepFocus: boolean;
}

const Cell = ({ unicode, label, on, onPick, keepFocus }: CellProps) => (
  <button
    type="button" title={label} aria-label={label} className={`${CELL} ${on ? CHOSEN : ''}`}
    onMouseDown={keepFocus ? (event) => event.preventDefault() : undefined}
    onClick={(event) => onPick(event.currentTarget.getBoundingClientRect())}
  >
    {unicode}
  </button>
);

/** Every emoji, searchable by name and keyword in the page's language, the recently and often used first. */
export const EmojiGrid = ({ mine, onPick, keepFocus = false }: EmojiGridProps) => {
  const [query, setQuery] = useState('');
  const { all, shown, recent } = useShown(query);
  const pick = (emoji: string, from: DOMRect) => {
    countEmojiUse(emoji);
    onPick(emoji, from);
  };
  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <SearchField label={messageStrings.emojiSearch} value={query} onChange={setQuery} />
      <div className={GRID}>
        {all === null ? <p className={NOTE}>{messageStrings.emojiLoading}</p> : null}
        {recent.length > 0 ? <p className={NOTE}>{messageStrings.emojiRecent}</p> : null}
        {recent.map((emoji) => (
          <Cell
            key={`recent-${emoji}`} unicode={emoji} label={emoji} on={mine === emoji}
            onPick={(from) => pick(emoji, from)} keepFocus={keepFocus}
          />
        ))}
        {recent.length > 0 ? <p className={NOTE}>{messageStrings.emojiAll}</p> : null}
        {all !== null && shown.length === 0 ? <p className={NOTE}>{messageStrings.emojiNone}</p> : null}
        {shown.map((emoji) => (
          <Cell
            key={emoji.unicode} unicode={emoji.unicode} label={emoji.label} on={mine === emoji.unicode}
            onPick={(from) => pick(emoji.unicode, from)} keepFocus={keepFocus}
          />
        ))}
      </div>
    </div>
  );
};
