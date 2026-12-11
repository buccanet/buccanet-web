import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';

import { openDirect } from '@/features/contacts/actions';
import { roomName, roomPeer } from '@/features/chat/utils/roomName';
import { useUnlocked } from '@/features/lock/hooks/useUnlocked';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import { formatListTime } from '@/i18n/dates';
import { useToday } from '@/i18n/useToday';
import type { SearchHit, SearchResults } from '@/sdk/messageTypes';
import type { SharedKind } from '@/sdk/roomTypes';
import type { Contact, RoomInfo } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { searchStrings as t } from '../constants/searchStrings';
import { aroundFirstHit } from '../utils/highlight';
import { holds } from '../utils/holds';
import { Highlighted } from './Highlighted';

const ROW = 'flex w-full items-center gap-3 px-4 py-2 text-start transition hover:bg-raised active:bg-line';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section aria-label={title} className="pb-2">
    <h3 className="px-4 pt-3 pb-1 text-caption font-semibold uppercase tracking-wider text-muted">{title}</h3>
    <ul>{children}</ul>
  </section>
);

/** A message found, its matching words marked; a locked room's message shows only that it is locked. */
const MessageHit = ({ hit, room, onOpen }: { hit: SearchHit; room: RoomInfo | undefined; onOpen: () => void }) => {
  const today = useToday();
  const unlocked = useUnlocked(hit.message.roomId);
  const hidden = Boolean(room?.locked) && !unlocked;
  const shown = aroundFirstHit(hit.message.text, hit.ranges);
  return (
    <li>
      <button type="button" className={`${ROW} flex-col items-stretch gap-1`} onClick={onOpen}>
        <span className="flex items-baseline gap-2 text-caption text-muted">
          <span className="min-w-0 flex-1 truncate">{hit.message.authorName} · {room ? roomName(room) : ''}</span>
          <time dateTime={hit.message.at}>{formatListTime(new Date(hit.message.at), today)}</time>
        </span>
        <span className="line-clamp-2 text-label">
          {hidden
            ? <span className="italic text-muted">{t.locked}</span>
            : <Highlighted text={shown.text} ranges={shown.ranges} />}
        </span>
      </button>
    </li>
  );
};

type Go = (path: string) => void;

const RoomResults = ({ rooms, go }: { rooms: RoomInfo[]; go: Go }) => (
  <Section title={t.rooms}>
    {rooms.map((room) => (
      <li key={room.roomId}>
        <button type="button" className={ROW} onClick={() => go(`/chat/${room.roomId}`)}>
          <PhotoAvatar
            name={roomName(room)} kind={roomPeer(room)?.kind ?? 'human'} photo={roomPeer(room)?.photo} size={36}
          />
          <span className="min-w-0 flex-1 truncate text-body">{roomName(room)}</span>
        </button>
      </li>
    ))}
  </Section>
);

/** People found; a tap opens the direct chat with them. */
const ContactResults = ({ contacts, go }: { contacts: Contact[]; go: Go }) => {
  const session = useSession();
  return (
    <Section title={t.contacts}>
      {contacts.map((contact) => (
        <li key={contact.personId}>
          <button
            type="button" className={ROW}
            onClick={() => void openDirect(session, contact.personId).then((room) => go(`/chat/${room.roomId}`))}
          >
            <PhotoAvatar name={contact.name} kind={contact.kind} photo={contact.photo} size={36} />
            <span className="min-w-0 flex-1 truncate text-body">{contact.name}</span>
          </button>
        </li>
      ))}
    </Section>
  );
};

const MessageResults = ({ hits, go }: { hits: SearchHit[]; go: Go }) => {
  const { rooms } = useBuccanet();
  return (
    <Section title={t.messages}>
      {hits.map((hit) => (
        <MessageHit
          key={`${hit.message.roomId}/${hit.message.id}`} hit={hit}
          room={rooms.find((room) => room.roomId === hit.message.roomId)}
          onOpen={() => go(`/chat/${hit.message.roomId}/m/${hit.message.id}`)}
        />
      ))}
    </Section>
  );
};

const KINDS: { kind: SharedKind | null; label: string }[] = [
  { kind: null, label: t.allKinds }, { kind: 'media', label: t.media }, { kind: 'files', label: t.files },
  { kind: 'links', label: t.links }, { kind: 'voice', label: t.voice }, { kind: 'polls', label: t.polls },
];

const chipClass = (on: boolean): string => [
  'inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-label transition',
  on ? 'border-accent-fg bg-accent/15 text-fg' : 'border-line text-muted hover:text-fg',
].join(' ');

/** The kinds of content a search narrows to, keeping its words. */
const KindChips = ({ kind, onKind }: { kind: SharedKind | null; onKind: (kind: SharedKind | null) => void }) => (
  <div role="radiogroup" aria-label={t.kinds} className="scroll-thin flex gap-2 overflow-x-auto px-4 pt-3">
    {KINDS.map((entry) => (
      <button
        key={entry.label} type="button" role="radio" aria-checked={kind === entry.kind}
        className={chipClass(kind === entry.kind)} onClick={() => onKind(entry.kind)}
      >
        {entry.label}
      </button>
    ))}
  </div>
);

/** Rooms, people and messages that match, each opening where it belongs: a message opens its room at it. */
export const SearchResultsView = ({ results, onDone }: { results: SearchResults; onDone: () => void }) => {
  const navigate = useNavigate();
  const [kind, setKind] = useState<SharedKind | null>(null);
  const go = (path: string) => {
    onDone();
    void navigate(path);
  };
  const rooms = kind ? [] : results.rooms.filter((room) => !room.devices);
  const contacts = kind ? [] : results.contacts;
  const hits = kind ? results.messages.filter((hit) => holds(hit.message, kind)) : results.messages;
  return (
    <div className="scroll-thin flex-1 overflow-y-auto">
      <KindChips kind={kind} onKind={setKind} />
      {rooms.length + contacts.length + hits.length === 0 ? (
        <p className="p-4 text-label text-muted">{t.none}</p>
      ) : null}
      {rooms.length > 0 ? <RoomResults rooms={rooms} go={go} /> : null}
      {contacts.length > 0 ? <ContactResults contacts={contacts} go={go} /> : null}
      {hits.length > 0 ? <MessageResults hits={hits} go={go} /> : null}
    </div>
  );
};
