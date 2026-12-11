import { useState } from 'react';
import { MonitorSmartphone, Plus, Shield, Star, Users, type LucideIcon } from 'lucide-react';

import { DesignerCredit } from '@/components/DesignerCredit';
import { LegalLinks } from '@/components/LegalLinks';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { useBuccanet } from '@/sdk/useBuccanet';

import { ContactsDialog } from '@/features/contacts/components/ContactsDialog';
import { DevicesDialog } from '@/features/devices/components/DevicesDialog';
import { InvitationList } from '@/features/contacts/components/InvitationList';
import { ProfileButton } from '@/features/profile/components/ProfileButton';

import { roomStrings } from '../constants/roomStrings';
import { messageStrings } from '../constants/messageStrings';
import { PrivacyDialog } from './PrivacyDialog';
import { RoomList } from './RoomList';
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

/**
 * The person's rooms, with who they are, the way to create a room and the app's legal line. Hidden on a phone while
 * a room is open.
 */
export const RoomSidebar = ({ hidden, onCreate }: { hidden: boolean; onCreate: () => void }) => {
  const state = useBuccanet();
  const [privacy, setPrivacy] = useState(false);
  const [contacts, setContacts] = useState(false);
  const [devices, setDevices] = useState(false);
  const [starred, setStarred] = useState(false);
  return (
    <aside className={`flex w-full flex-col border-e border-line bg-surface md:w-80 ${hidden ? 'max-md:hidden' : ''}`}>
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <ProfileButton />
        <Button size="icon" onClick={onCreate} aria-label={roomStrings.newRoom} title={roomStrings.newRoom}>
          <Icon icon={Plus} />
        </Button>
      </header>
      <InvitationList />
      <RoomList rooms={state.rooms} hidden={hidden} />
      <footer className="mt-auto space-y-2 border-t border-line px-4 py-3">
        <div className="grid grid-cols-4 gap-1">
          <FooterButton icon={Users} label={roomStrings.contacts} onClick={() => setContacts(true)} />
          <FooterButton icon={MonitorSmartphone} label={roomStrings.devices} onClick={() => setDevices(true)} />
          <FooterButton icon={Star} label={messageStrings.openStarred} onClick={() => setStarred(true)} />
          <FooterButton icon={Shield} label={roomStrings.privacy} onClick={() => setPrivacy(true)} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <LegalLinks />
          <DesignerCredit />
        </div>
      </footer>
      {privacy ? <PrivacyDialog onClose={() => setPrivacy(false)} /> : null}
      {contacts ? <ContactsDialog onClose={() => setContacts(false)} /> : null}
      {devices ? <DevicesDialog onClose={() => setDevices(false)} /> : null}
      {starred ? <StarredDialog onClose={() => setStarred(false)} /> : null}
    </aside>
  );
};
