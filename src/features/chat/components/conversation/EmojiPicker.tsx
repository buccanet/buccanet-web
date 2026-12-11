import { useDeferredValue, useEffect, useMemo, useState } from 'react';

import { Popover } from '@/components/ui/Popover';
import { SearchField } from '@/components/ui/SearchField';
import { locale } from '@/i18n/locale';

import { messageStrings } from '../../constants/messageStrings';

interface EmojiPickerProps {
  anchor: DOMRect;
  /** The emoji the person reacted with, ringed so a tap takes it back. */
  mine: string | undefined;
  onPick: (emoji: string) => void;
  onClose: () => void;
}

interface Emoji {
  unicode: string;
  label: string;
  tags?: string[];
  group?: number;
}

/** Emojibase's group of skin tone and hair components, which are no reaction on their own. */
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

const CELL = 'grid size-10 place-items-center rounded-small text-title transition hover:bg-raised active:scale-90';

/** Every emoji, searchable by name and keyword in the page's language. */
export const EmojiPicker = ({ anchor, mine, onPick, onClose }: EmojiPickerProps) => {
  const [all, setAll] = useState<Emoji[] | null>(null);
  const [query, setQuery] = useState('');
  const wanted = useDeferredValue(query);
  useEffect(() => {
    void loadEmoji().then(setAll);
  }, []);
  const shown = useMemo(() => {
    const words = folded(wanted).split(/\s+/).filter(Boolean);
    return (all ?? []).filter((emoji) => words.length === 0 || matches(emoji, words));
  }, [all, wanted]);
  return (
    <Popover anchor={anchor} label={messageStrings.emojiTitle} onClose={onClose}>
      <div className="w-80 max-w-full space-y-2 p-1">
        <SearchField label={messageStrings.emojiSearch} value={query} onChange={setQuery} />
        <div className="scroll-thin grid h-64 grid-cols-7 content-start gap-1 overflow-y-auto">
          {all === null ? <p className="col-span-7 p-2 text-label text-muted">{messageStrings.emojiLoading}</p> : null}
          {all !== null && shown.length === 0 ? (
            <p className="col-span-7 p-2 text-label text-muted">{messageStrings.emojiNone}</p>
          ) : null}
          {shown.map((emoji) => (
            <button
              key={emoji.unicode} type="button" title={emoji.label} aria-label={emoji.label}
              className={`${CELL} ${mine === emoji.unicode ? 'bg-accent/20 ring-1 ring-accent-fg' : ''}`}
              onClick={() => onPick(emoji.unicode)}
            >
              {emoji.unicode}
            </button>
          ))}
        </div>
      </div>
    </Popover>
  );
};
