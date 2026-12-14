import { useState, type FocusEvent } from 'react';
import { MonitorSmartphone, Plus, Settings, Star, Users, type LucideIcon } from 'lucide-react';

import { DesignerCredit } from '@/components/DesignerCredit';
import { LegalLinks } from '@/components/LegalLinks';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SearchField } from '@/components/ui/SearchField';
import { ariaShortcut, shortcutLabel } from '@/components/ui/shortcuts';
import type { SharedKind } from '@/sdk/roomTypes';
import { useBuccanet } from '@/sdk/useBuccanet';

import { ContactsDialog } from '@/features/contacts/components/ContactsDialog';
import { DevicesDialog } from '@/features/devices/components/DevicesDialog';
import { InvitationList } from '@/features/contacts/components/InvitationList';
import { WaitingJoins } from '@/features/join/components/WaitingJoins';
import { NotificationOffer } from '@/features/notifications/components/NotificationOffer';
import { ProfileButton } from '@/features/profile/components/ProfileButton';
import { RoomList } from '@/features/rooms/components/RoomList';
import { SearchKindChips } from '@/features/search/components/SearchKindChips';
import { SearchResultsView } from '@/features/search/components/SearchResultsView';
import { searchStrings } from '@/features/search/constants/searchStrings';
import { useSearch } from '@/features/search/hooks/useSearch';

import { messageStrings } from '../constants/messageStrings';
import { roomStrings } from '../constants/roomStrings';
import { SHORTCUTS } from '../constants/shortcuts';
import { useSearchShortcut } from '../hooks/useSearchShortcut';
import { SettingsDialog } from './SettingsDialog';

import { StarredDialog } from './StarredDialog';

const FOOTER_BUTTON = 'flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-control px-1 py-2 '
  + 'text-caption text-muted transition hover:bg-raised hover:text-fg active:bg-line';

/** One of the sidebar's destinations: its icon over its name, so a longer translation still fits. */
interface FooterButtonProps {
  icon: LucideIcon;
  label: string;
  /** The destination is open now. */
  active: boolean;
  onClick: () => void;
}

const FooterButton = ({ icon, label, active, onClick }: FooterButtonProps) => (
  <button
    type="button" className={`${FOOTER_BUTTON} ${active ? 'bg-raised text-fg' : ''}`} aria-pressed={active}
    onClick={onClick}
  >
    <Icon icon={icon} size="1.25rem" />
    <span className="max-w-full truncate">{label}</span>
  </button>
);

type FooterDialog = 'settings' | 'contacts' | 'devices' | 'starred' | null;

const DESTINATIONS: { key: Exclude<FooterDialog, null>; icon: LucideIcon; label: string }[] = [
  { key: 'contacts', icon: Users, label: roomStrings.contacts },
  { key: 'devices', icon: MonitorSmartphone, label: roomStrings.devices },
  { key: 'starred', icon: Star, label: messageStrings.openStarred },
  { key: 'settings', icon: Settings, label: roomStrings.settings },
];

/** The sidebar's destinations and the app's legal line, each destination a dialog over the page. */
const SidebarFooter = () => {
  const [open, setOpen] = useState<FooterDialog>(null);
  const close = () => setOpen(null);
  return (
    <footer className="mt-auto space-y-2 border-t border-line px-4 py-3">
      <div className="grid grid-cols-4 gap-1">
        {DESTINATIONS.map((destination) => (
          <FooterButton
            key={destination.key} icon={destination.icon} label={destination.label} active={open === destination.key}
            onClick={() => setOpen(destination.key)}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LegalLinks />
        <DesignerCredit />
      </div>
      {open === 'settings' ? <SettingsDialog onClose={close} /> : null}
      {open === 'contacts' ? <ContactsDialog onClose={close} /> : null}
      {open === 'devices' ? <DevicesDialog onClose={close} /> : null}
      {open === 'starred' ? <StarredDialog onClose={close} /> : null}
    </footer>
  );
};

/**
 * The search above the rooms: its words, the kind of content it narrows to, and whether its chips show, which they
 * do while the search has focus, words or a kind.
 */
const useSearchBox = () => {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<SharedKind | null>(null);
  const [focused, setFocused] = useState(false);
  const results = useSearch(query, kind);
  return {
    query, setQuery, kind, setKind, results,
    open: focused || query.trim() !== '' || kind !== null,
    onFocus: () => setFocused(true),
    onBlur: (event: FocusEvent) => setFocused(event.currentTarget.contains(event.relatedTarget as Node | null)),
    clear: () => {
      setQuery('');
      setKind(null);
    },
  };
};

/** The search field's tooltip, which names its shortcut. */
const SEARCH_TITLE = `${searchStrings.field} (${shortcutLabel(SHORTCUTS.search)})`;

/**
 * The person's rooms, with who they are, the way to create a room, the search across the device and the app's
 * legal line. Hidden on a phone while a room is open.
 */
export const RoomSidebar = ({ hidden, onCreate }: { hidden: boolean; onCreate: () => void }) => {
  const state = useBuccanet();
  const search = useSearchBox();
  const searchField = useSearchShortcut();
  return (
    <aside className={`flex w-full flex-col border-e border-line bg-surface md:w-80 ${hidden ? 'max-md:hidden' : ''}`}>
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <ProfileButton />
        <Button size="icon" onClick={onCreate} aria-label={roomStrings.newRoom} title={roomStrings.newRoom}>
          <Icon icon={Plus} />
        </Button>
      </header>
      <div onFocus={search.onFocus} onBlur={search.onBlur}>
        <SearchField
          ref={searchField} label={searchStrings.field} placeholder={searchStrings.fieldShort} value={search.query}
          onChange={search.setQuery} className="px-4 pt-3" title={SEARCH_TITLE}
          aria-keyshortcuts={ariaShortcut(SHORTCUTS.search)}
        />
        {search.open ? <SearchKindChips kind={search.kind} onKind={search.setKind} /> : null}
      </div>
      <NotificationOffer />
      <InvitationList />
      <WaitingJoins />
      {search.results ? <SearchResultsView results={search.results} kind={search.kind} onDone={search.clear} /> : (
        <RoomList rooms={state.rooms} hidden={hidden} onCreate={onCreate} />
      )}
      <SidebarFooter />
    </aside>
  );
};
