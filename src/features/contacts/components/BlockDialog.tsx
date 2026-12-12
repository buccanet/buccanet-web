import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useSession } from '@/sdk/useBuccanet';

import { blockPerson } from '../actions';
import { contactsStrings as s } from '../constants/strings';

interface BlockDialogProps {
  personId: string;
  name: string;
  onClose: () => void;
  /** Offers to report the person as well, with the reason and words a report carries. */
  onReport?: () => void;
}

/** Asks before blocking a person, says what blocking does, and offers a report where the person can be reported. */
export const BlockDialog = ({ personId, name, onClose, onReport }: BlockDialogProps) => {
  const session = useSession();
  return (
    <ConfirmDialog
      title={s.blockTitle(name)} confirmLabel={s.block} variant="danger" onClose={onClose}
      onConfirm={() => blockPerson(session, personId)}
    >
      <p>{s.blockMoves(name)}</p>
      <p>{s.blockNoNotice(name)}</p>
      <p>{s.blockUndo(name)}</p>
      {onReport ? (
        <Button variant="ghost" size="small" className="-ms-3" onClick={onReport}>{s.reportInstead}</Button>
      ) : null}
    </ConfirmDialog>
  );
};
