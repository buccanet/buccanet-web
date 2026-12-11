import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useSession } from '@/sdk/useBuccanet';

import { blockPerson } from '../actions';
import { contactsStrings as s } from '../constants/strings';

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
      title={s.blockTitle(name)} confirmLabel={s.block} variant="danger" onClose={onClose}
      onConfirm={() => blockPerson(session, personId)}
    >
      <p>{s.blockMoves(name)}</p>
      <p>{s.blockNoNotice(name)}</p>
      <p>{s.blockUndo(name)}</p>
    </ConfirmDialog>
  );
};
