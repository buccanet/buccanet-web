import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useSession } from '@/sdk/useBuccanet';

import { blockPerson } from '../actions';

interface BlockDialogProps {
  personId: string;
  name: string;
  onClose: () => void;
}

/** Asks before blocking a person, and says what blocking does. */
export const BlockDialog = ({ personId, name, onClose }: BlockDialogProps) => {
  const session = useSession();
  return (
    <ConfirmDialog
      title={`Block ${name}?`} confirmLabel="Block" variant="danger" onClose={onClose}
      onConfirm={() => blockPerson(session, personId)}
    >
      <p>
        {name} moves to Blocked in your contacts. Your devices delete the invitations {name} sends you to rooms and
        direct chats unread.
      </p>
      <p>{name} gets no notice. You stay in the rooms you share, where {name}&apos;s messages keep showing.</p>
      <p>Unblock {name} in Contacts at any time.</p>
    </ConfirmDialog>
  );
};
