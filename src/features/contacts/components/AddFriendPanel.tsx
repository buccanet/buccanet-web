import type { FriendNameState } from '../hooks/useFriendName';
import { AddByLink } from './AddByLink';
import { AddByName } from './AddByName';
import { ContactQr } from './ContactQr';
import { ShareName } from './ShareName';

/** The ways to add a friend: a one time name to share, the QR code, a name typed, a link pasted. */
export const AddFriendPanel = ({ friendName }: { friendName: FriendNameState }) => (
  <div className="space-y-6">
    <ShareName {...friendName} />
    <AddByName />
    <ContactQr />
    <AddByLink />
  </div>
);
