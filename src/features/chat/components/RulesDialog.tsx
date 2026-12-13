import { useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { TextArea } from '@/components/ui/TextArea';
import { useControlState } from '@/components/ui/useControlState';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { common } from '@/i18n/common';

import { setRoomRules } from '../actions';
import { roomDialogStrings as t } from '../constants/roomDialogStrings';

/** Longest rules a room keeps, as the protocol bounds them. */
const RULES_MAX_CHARS = 8000;

interface RulesDialogProps {
  room: RoomInfo;
  onClose: () => void;
}

const RULES_TEXT = 'max-h-80 overflow-y-auto whitespace-pre-wrap rounded-control border border-line bg-canvas p-3 '
  + 'text-label';

const versionOf = (room: RoomInfo): string => (room.rules ? t.rulesVersion(room.rules.version) : t.noRulesYet);

/** A member who is not an admin reads the rules. */
const RulesReader = ({ room, onClose }: RulesDialogProps) => (
  <Modal title={t.rulesTitle} onClose={onClose}>
    <p className="text-label text-muted">{versionOf(room)} {t.rulesSetBy}</p>
    <p className={RULES_TEXT}>
      {room.rules?.text ?? t.rulesEmpty}
    </p>
    <div className="flex justify-end">
      <Button onClick={onClose}>{common.close}</Button>
    </div>
  </Modal>
);

/** A room admin edits the rules every member and agent receives. */
const RulesEditor = ({ room, onClose }: RulesDialogProps) => {
  const session = useSession();
  const [text, setText] = useState(room.rules?.text ?? '');
  const { state, busy, run } = useControlState();
  const [error, setError] = useState<string | null>(null);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const saved = await run(() => setRoomRules(session, room.roomId, text).then(() => true, (cause: unknown) => {
      setError(cause instanceof Error ? cause.message : String(cause));
      throw cause;
    }));
    if (saved) {
      onClose();
    }
  };

  return (
    <Modal title={t.rulesTitle} onClose={onClose}>
      <form onSubmit={save} className="space-y-4">
        <p className="text-label text-muted">
          {versionOf(room)} {t.rulesReach}
        </p>
        <TextArea
          id="room-rules" label={t.rulesField} rows={10} maxLength={RULES_MAX_CHARS} value={text}
          onChange={(event) => setText(event.target.value)}
        />
        {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
          <Button type="submit" state={state} disabled={!busy && !text.trim()}>
            {busy ? common.saving : t.saveRules}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export const RulesDialog = ({ room, onClose }: RulesDialogProps) =>
  room.admin ? <RulesEditor room={room} onClose={onClose} /> : <RulesReader room={room} onClose={onClose} />;
