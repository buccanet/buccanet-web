import { useState } from 'react';

import { DesignerCredit } from '@/components/DesignerCredit';
import { LegalLinks } from '@/components/LegalLinks';
import { Button } from '@/components/ui/Button';
import { useBuccanet } from '@/sdk/useBuccanet';

import { ContactsDialog } from '@/features/contacts/components/ContactsDialog';
import { DevicesDialog } from '@/features/devices/components/DevicesDialog';
import { InvitationList } from '@/features/contacts/components/InvitationList';
import { ProfileButton } from '@/features/profile/components/ProfileButton';

import { PrivacyDialog } from './PrivacyDialog';
import { RoomList } from './RoomList';

/**
 * The person's rooms, with who they are, the way to create a room and the app's legal line. Hidden on a phone while
 * a room is open.
 */
export const RoomSidebar = ({ hidden, onCreate }: { hidden: boolean; onCreate: () => void }) => {
  const state = useBuccanet();
  const [privacy, setPrivacy] = useState(false);
  const [contacts, setContacts] = useState(false);
  const [devices, setDevices] = useState(false);
  return (
    <aside className={`flex w-full flex-col border-r border-line bg-ink-2/60 md:w-80 ${hidden ? 'max-md:hidden' : ''}`}>
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <ProfileButton />
        <Button size="compact" onClick={onCreate}>New room</Button>
      </header>
      <InvitationList />
      <RoomList rooms={state.rooms} messages={state.messages} />
      <footer className="mt-auto space-y-2 border-t border-line px-4 py-3">
        <div className="flex gap-2">
          <Button variant="outline" size="compact" className="flex-1" onClick={() => setContacts(true)}>
            Contacts
          </Button>
          <Button variant="outline" size="compact" className="flex-1" onClick={() => setDevices(true)}>Devices</Button>
          <Button variant="outline" size="compact" className="flex-1" onClick={() => setPrivacy(true)}>Privacy</Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <LegalLinks />
          <DesignerCredit />
        </div>
      </footer>
      {privacy ? <PrivacyDialog onClose={() => setPrivacy(false)} /> : null}
      {contacts ? <ContactsDialog onClose={() => setContacts(false)} /> : null}
      {devices ? <DevicesDialog onClose={() => setDevices(false)} /> : null}
    </aside>
  );
};
