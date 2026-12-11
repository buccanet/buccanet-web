import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { common } from '@/i18n/common';

import { messageStrings } from '../../constants/messageStrings';

interface DeleteDialogProps {
  /** How many messages the person deletes. */
  count: number;
  /** How many of them may be deleted for everyone now; none hides the choice. */
  forEveryone: number;
  onDeleteForMe: () => Promise<void>;
  onDeleteForEveryone: () => Promise<void>;
  onClose: () => void;
}

/**
 * Deleting messages: for the person, which Undo brings back for a moment, or for everyone when the messages allow
 * it, each choice saying what it does.
 */
export const DeleteDialog = (props: DeleteDialogProps) => {
  const { count, forEveryone, onDeleteForMe, onDeleteForEveryone, onClose } = props;
  const [busy, setBusy] = useState(false);
  const act = (action: () => Promise<void>) => {
    setBusy(true);
    void action().finally(onClose);
  };
  return (
    <Modal title={count > 1 ? messageStrings.deleteTitleMany(count) : messageStrings.deleteTitle} onClose={onClose}>
      <div className="space-y-2 text-label leading-relaxed text-muted">
        <p>{messageStrings.deleteForMeHint}</p>
        {forEveryone > 0 ? <p>{messageStrings.deleteForEveryoneHint}</p> : null}
        {forEveryone > 0 && forEveryone < count ? <p>{messageStrings.deleteSomeOnly(forEveryone, count)}</p> : null}
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" disabled={busy} onClick={onClose}>{common.cancel}</Button>
        <Button variant="outline" disabled={busy} onClick={() => act(onDeleteForMe)}>
          {messageStrings.deleteForMe}
        </Button>
        {forEveryone > 0 ? (
          <Button variant="danger" disabled={busy} onClick={() => act(onDeleteForEveryone)}>
            {messageStrings.deleteForEveryone}
          </Button>
        ) : null}
      </div>
    </Modal>
  );
};
