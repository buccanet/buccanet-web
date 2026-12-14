import { useState } from 'react';
import { FileText } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { VoicePlayer } from '@/features/media/components/VoicePlayer';
import { useMediaUrl } from '@/features/media/hooks/useMediaUrl';
import { formatSize } from '@/i18n/units';
import type { AttachmentView } from '@/sdk/types';

import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { useSharedItems, type SharedItems } from '../hooks/useSharedItems';

type Tab = keyof SharedItems;

interface TabEntry {
  tab: Tab;
  label: string;
}

const TABS: TabEntry[] = [
  { tab: 'media', label: t.media }, { tab: 'files', label: t.files }, { tab: 'links', label: t.links },
  { tab: 'voice', label: t.voice },
];

const TAB = 'tap-zone h-8 shrink-0 whitespace-nowrap rounded-full px-3 text-label';
const LINK = 'block truncate text-label text-accent-fg underline';

/** The classes of one tab, ringed when it is the open one. */
const tabClass = (on: boolean): string =>
  `${TAB} ${on ? 'bg-accent/15 text-fg ring-1 ring-accent-fg' : 'text-muted hover:text-fg'}`;

interface ThumbProps {
  attachment: AttachmentView;
}

/** A square preview of one shared photo or video. */
const Thumb = ({ attachment }: ThumbProps) => {
  const url = useMediaUrl(attachment, false);
  return (
    <span className="block aspect-square overflow-hidden rounded-small bg-raised">
      {url ? <img src={url} alt="" className="size-full object-cover" /> : null}
    </span>
  );
};

interface SharedListProps {
  items: SharedItems;
}

/** The shared photos and videos in a grid of four columns. */
const MediaGrid = ({ items }: SharedListProps) => (
  <div className="grid grid-cols-4 gap-1">
    {items.media.map(({ attachment }) => <Thumb key={attachment.id} attachment={attachment} />)}
  </div>
);

/** The shared links, each opening in a new tab. */
const LinkList = ({ items }: SharedListProps) => (
  <ul className="space-y-1">
    {items.links.map((link, index) => (
      <li key={`${link.message.id}-${index}`}>
        <a href={link.href} target="_blank" rel="noopener noreferrer" className={LINK}>{link.text}</a>
      </li>
    ))}
  </ul>
);

/** The shared files with their names and sizes. */
const FileList = ({ items }: SharedListProps) => (
  <ul className="space-y-1">
    {items.files.map(({ attachment }) => (
      <li key={attachment.id} className="flex items-center gap-2 text-label">
        <Icon icon={FileText} size="1rem" className="text-muted" />
        <span className="min-w-0 flex-1 truncate">{attachment.name ?? attachment.kind}</span>
        <span className="text-caption text-muted">{formatSize(attachment.size)}</span>
      </li>
    ))}
  </ul>
);

interface TabBodyProps {
  items: SharedItems;
  tab: Tab;
}

/** The room's voice messages, each playable in place. */
const VoiceList = ({ items }: SharedListProps) => (
  <ul className="space-y-2">
    {items.voice.map(({ message, attachment }) => (
      <li key={attachment.id} className="space-y-1">
        <p className="text-caption text-muted">{message.authorName}</p>
        <VoicePlayer attachment={attachment} author={message.authorName} />
      </li>
    ))}
  </ul>
);

/** What the open tab holds, or the words saying the room shared none of it. */
const TabBody = ({ items, tab }: TabBodyProps) => {
  if (items[tab].length === 0) {
    return <p className="text-label text-muted">{t.nothingShared}</p>;
  }
  if (tab === 'media') {
    return <MediaGrid items={items} />;
  }
  if (tab === 'links') {
    return <LinkList items={items} />;
  }
  if (tab === 'voice') {
    return <VoiceList items={items} />;
  }
  return <FileList items={items} />;
};

interface SharedItemsViewProps {
  roomId: string;
}

/** The photos and videos, files, links and voice messages the room shared, newest first. */
export const SharedItemsView = ({ roomId }: SharedItemsViewProps) => {
  const items = useSharedItems(roomId);
  const [tab, setTab] = useState<Tab>('media');
  return (
    <section className="space-y-2">
      <h3 className="text-label font-semibold">{t.shared}</h3>
      <div role="tablist" className="flex flex-wrap gap-2">
        {TABS.map((entry) => (
          <button
            key={entry.tab}
            type="button"
            role="tab"
            aria-selected={tab === entry.tab}
            className={tabClass(tab === entry.tab)}
            onClick={() => setTab(entry.tab)}
          >
            {entry.label}{items ? ` ${items[entry.tab].length}` : ''}
          </button>
        ))}
      </div>
      {items ? <TabBody items={items} tab={tab} /> : null}
    </section>
  );
};
