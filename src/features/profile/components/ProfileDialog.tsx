import { Button } from '@/components/ui/Button';
import { FileButton } from '@/components/ui/FileButton';
import { Modal } from '@/components/ui/Modal';
import { DeleteDeviceButton } from '@/features/devices/components/DeleteDeviceDialog';
import { useBuccanet } from '@/sdk/useBuccanet';

import { usePhotoEditor } from '../hooks/usePhotoEditor';
import { profileStrings as s } from '../constants/strings';
import { PhotoAvatar } from './PhotoAvatar';

/**
 * The person's name and photo, and the way to delete this device. The photo shows to the members of every room and on
 * the person's other devices.
 */
export const ProfileDialog = ({ onClose }: { onClose: () => void }) => {
  const { me } = useBuccanet();
  const editor = usePhotoEditor();
  if (!me) {
    return null;
  }
  return (
    <Modal title={s.title} onClose={onClose}>
      <div className="flex items-center gap-4">
        <PhotoAvatar name={me.name} kind={me.kind} photo={me.photo} size={96} />
        <div className="min-w-0">
          <p className="truncate text-title font-semibold">{me.name}</p>
          <p className="text-label text-muted">{s.photoNote}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <FileButton
          accept="image/*" className="flex-1" disabled={editor.busy} onFile={(file) => void editor.choose(file)}
        >
          {me.photo ? s.changePhoto : s.choosePhoto}
        </FileButton>
        {me.photo ? (
          <Button variant="danger" className="flex-1" disabled={editor.busy} onClick={() => void editor.remove()}>
            {s.removePhoto}
          </Button>
        ) : null}
      </div>
      {editor.busy ? <p role="status" className="text-label text-muted">{s.updating}</p> : null}
      {editor.error ? <p role="alert" className="text-label text-danger">{editor.error}</p> : null}
      <DeleteDeviceButton />
    </Modal>
  );
};
