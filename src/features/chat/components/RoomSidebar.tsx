import { useState } from 'react';
import { MonitorSmartphone, Plus, Shield, Star, Users, type LucideIcon } from 'lucide-react';

import { DesignerCredit } from '@/components/DesignerCredit';
import { LegalLinks } from '@/components/LegalLinks';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { SearchField } from '@/components/ui/SearchField';
import { useBuccanet } from '@/sdk/useBuccanet';

import { ContactsDialog } from '@/features/contacts/components/ContactsDialog';
import { DevicesDialog } from '@/features/devices/components/DevicesDialog';
import { InvitationList } from '@/features/contacts/components/InvitationList';
import { NotificationOffer } from '@/features/notifications/components/NotificationOffer';
import { ProfileButton } from '@/features/profile/components/ProfileButton';
import { RoomList } from '@/features/rooms/components/RoomList';
import { SearchResultsView } from '@/features/search/components/SearchResultsView';
import { searchStrings } from '@/features/search/constants/searchStrings';
import { useSearch } from '@/features/search/hooks/useSearch';

import { roomStrings } from '../constants/roomStrings';
import { messageStrings } from '../constants/messageStrings';
import { PrivacyDialog } from './PrivacyDialog';

import { StarredDialog } from './StarredDialog';

const FOOTER_BUTTON = 'flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-control px-1 py-2 '
  + 'text-caption text-muted transition hover:bg-raised hover:text-fg active:bg-line';

/** One of the sidebar's destinations: its icon over its name, so a longer translation still fits. */
const FooterButton = ({ icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) => (
  <button type="button" className={FOOTER_BUTTON} onClick={onClick}>
    <Icon icon={icon} size="1.25rem" />
    <span className="max-w-full truncate">{label}</span>
  </button>
);

type FooterDialog = 'privacy' | 'contacts' | 'devices' | 'starred' | null;

/** The sidebar's destinations and the app's legal line, each destination a dialog over the page. */
const SidebarFooter = () => {
  const [open, setOpen] = useState<FooterDialog>(null);
  const close = () => setOpen(null);
  return (
    <footer className="mt-auto space-y-2 border-t border-line px-4 py-3">
      <div className="grid grid-cols-4 gap-1">
        <FooterButton icon={Users} label={roomStrings.contacts} onClick={() => setOpen('contacts')} />
        <FooterButton icon={MonitorSmartphone} label={roomStrings.devices} onClick={() => setOpen('devices')} />
        <FooterButton icon={Star} label={messageStrings.openStarred} onClick={() => setOpen('starred')} />
        <FooterButton icon={Shield} label={roomStrings.privacy} onClick={() => setOpen('privacy')} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <LegalLinks />
        <DesignerCredit />
      </div>
      {open === 'privacy' ? <PrivacyDialog onClose={close} /> : null}
      {open === 'contacts' ? <ContactsDialog onClose={close} /> : null}
      {open === 'devices' ? <DevicesDialog onClose={close} /> : null}
      {open === 'starred' ? <StarredDialog onClose={close} /> : null}
    </footer>
  );
};

/**
 * The person's rooms, with who they are, the way to create a room, the search across the device and the app's
 * legal line. Hidden on a phone while a room is open.
 */
export const RoomSidebar = ({ hidden, onCreate }: { hidden: boolean; onCreate: () => void }) => {
  const state = useBuccanet();
  const [query, setQuery] = useState('');
  const results = useSearch(query);
  return (
    <aside className={`flex w-full flex-col border-e border-line bg-surface md:w-80 ${hidden ? 'max-md:hidden' : ''}`}>
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <ProfileButton />
        <Button size="icon" onClick={onCreate} aria-label={roomStrings.newRoom} title={roomStrings.newRoom}>
          <Icon icon={Plus} />
        </Button>
      </header>
      <SearchField label={searchStrings.field} value={query} onChange={setQuery} className="px-4 pt-3" />
      <NotificationOffer />
      <InvitationList />
      {results && query.trim() ? <SearchResultsView results={results} onDone={() => setQuery('')} /> : (
        <RoomList rooms={state.rooms} hidden={hidden} />
      )}
      <SidebarFooter />
    </aside>
  );
};
