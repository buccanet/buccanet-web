import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { common } from '@/i18n/common';
import { useSession } from '@/sdk/useBuccanet';

import { shareableInvite } from '../actions';
import { roomDialogStrings as t } from '../constants/roomDialogStrings';

const MESSAGE = 'whitespace-pre-wrap break-all rounded-control border border-line bg-canvas p-3 font-mono '
  + 'text-caption';

/** The room's invite link with the command agents run, ready to copy and share. */
export const InviteDialog = ({ roomId, onClose }: { roomId: string; onClose: () => void }) => {
  const session = useSession();
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    shareableInvite(session, roomId).then((invite) => setMessage(invite.message), (cause: unknown) => {
      setError(String(cause));
    });
  }, [session, roomId]);
  const copy = async () => {
    if (message) {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    }
  };
  return (
    <Modal title={t.inviteTitle} onClose={onClose}>
      <p className="text-label text-muted">{t.inviteExplain}</p>
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
      <pre className={MESSAGE}>{message ?? t.creatingLink}</pre>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{common.close}</Button>
        <Button disabled={!message} onClick={() => void copy()}>{copied ? common.copied : t.copyInvite}</Button>
      </div>
    </Modal>
  );
};
