import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { common } from '@/i18n/common';
import { roomName } from '@/features/chat/utils/roomName';
import { hasRoles } from '@/features/chat/utils/roomRoles';
import { pickFiles } from '@/features/media/utils/filePicker';
import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { renameRoom, setRoomDescription, setRoomPhoto } from '../api/roomDetails';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';
import { roomPhotoBytes } from '../utils/roomPhotoBytes';
import { RoomAvatar } from './RoomAvatar';

/** The words of a failure, whatever was thrown. */
const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

interface IdentityFormProps {
  room: RoomInfo;
  onDone: () => void;
}

/** An admin's form for the room's name and description. */
const IdentityForm = ({ room, onDone }: IdentityFormProps) => {
  const session = useSession();
  const [title, setTitle] = useState(room.title ?? '');
  const [description, setDescription] = useState(room.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    try {
      if (title.trim() && title.trim() !== room.title) {
        await renameRoom(session, room.roomId, title.trim());
      }
      if (description.trim() !== (room.description ?? '')) {
        await setRoomDescription(session, room.roomId, description.trim());
      }
      onDone();
    } catch (cause) {
      setError(messageOf(cause));
    }
  };
  return (
    <div className="space-y-3">
      <TextField id="room-title" label={t.name} value={title} onChange={(event) => setTitle(event.target.value)} />
      <TextArea
        id="room-description" label={t.description} value={description} rows={3}
        onChange={(event) => setDescription(event.target.value)}
      />
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" size="small" onClick={onDone}>{common.cancel}</Button>
        <Button size="small" onClick={() => void save()}>{common.save}</Button>
      </div>
    </div>
  );
};

/** The photo an admin picks, squared and made small, or removed. */
const usePhotoChange = (room: RoomInfo) => {
  const session = useSession();
  const [error, setError] = useState<string | null>(null);
  const change = async () => {
    const [file] = await pickFiles({ accept: 'image/*', multiple: false });
    if (!file) {
      return;
    }
    const bytes = await roomPhotoBytes(file);
    setError(bytes ? null : t.photoTooLarge);
    if (bytes) {
      await setRoomPhoto(session, room.roomId, bytes).catch((cause: unknown) => setError(messageOf(cause)));
    }
  };
  const remove = () => void setRoomPhoto(session, room.roomId, new Uint8Array());
  return { error, change, remove };
};

interface RoomIdentityProps {
  room: RoomInfo;
}

interface IdentityTextProps {
  room: RoomInfo;
  canEdit: boolean;
  onEdit: () => void;
}

/** The room's name and description as they read, with the button that edits them for its admins. */
const IdentityText = ({ room, canEdit, onEdit }: IdentityTextProps) => (
  <>
    <p className="text-title font-semibold">{roomName(room)}</p>
    {hasRoles(room) ? (
      <p className="whitespace-pre-wrap text-label text-muted">{room.description || t.noDescription}</p>
    ) : null}
    {canEdit ? <Button size="tiny" variant="ghost" onClick={onEdit}>{t.editDescription}</Button> : null}
  </>
);

/** The room's photo, name and description; its admins change them in place. */
export const RoomIdentity = ({ room }: RoomIdentityProps) => {
  const [editing, setEditing] = useState(false);
  const photo = usePhotoChange(room);
  const canEdit = room.admin && hasRoles(room);
  return (
    <section className="flex flex-col items-center gap-3 text-center">
      <RoomAvatar room={room} size={96} />
      {canEdit ? (
        <div className="flex gap-2">
          <Button size="tiny" variant="outline" onClick={() => void photo.change()}>{t.changePhoto}</Button>
          {room.photo ? <Button size="tiny" variant="ghost" onClick={photo.remove}>{t.removePhoto}</Button> : null}
        </div>
      ) : null}
      {photo.error ? <p role="alert" className="text-caption text-danger">{photo.error}</p> : null}
      {editing ? (
        <div className="w-full text-start"><IdentityForm room={room} onDone={() => setEditing(false)} /></div>
      ) : (
        <IdentityText room={room} canEdit={canEdit} onEdit={() => setEditing(true)} />
      )}
    </section>
  );
};
