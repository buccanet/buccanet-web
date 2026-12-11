import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';

import { useSession } from '@/sdk/useBuccanet';

import { common } from '@/i18n/common';

import { createRoom } from '../actions';
import { roomDialogStrings as t } from '../constants/roomDialogStrings';

export const NewRoomDialog = ({ onClose }: { onClose: () => void }) => {
  const navigate = useNavigate();
  const session = useSession();
  const [title, setTitle] = useState('');
  const [approval, setApproval] = useState(true);
  const [maxMembers, setMaxMembers] = useState(32);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      const room = await createRoom(session, title.trim(), approval, maxMembers);
      onClose();
      navigate(`/chat/${room.roomId}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
      setBusy(false);
    }
  };

  return (
    <Modal title={t.newRoomTitle} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <TextField id="room-title" label={t.roomName} maxLength={80} autoFocus value={title} onChange={(event) => setTitle(event.target.value)} />
        <Toggle label={t.approval} hint={t.approvalHint} checked={approval} onChange={setApproval} />
        <TextField
          id="room-max" label={t.memberLimit} type="number" min={2} max={1000} value={maxMembers}
          onChange={(event) => setMaxMembers(Number(event.target.value))}
        />
        {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
          <Button type="submit" disabled={busy}>{busy ? t.creating : t.createRoom}</Button>
        </div>
      </form>
    </Modal>
  );
};
