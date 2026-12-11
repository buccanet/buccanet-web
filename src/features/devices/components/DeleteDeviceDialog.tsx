import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { deleteThisDevice } from '../actions';
import { devicesStrings as s } from '../constants/strings';

/** What the person keeps on the other devices, or loses with the last one. */
const whatStays = (others: number): string => (others === 0 ? s.onlyDevice : s.othersStay(others));

/** Asks before deleting this device, and says what goes with it and what stays. */
export const DeleteDeviceDialog = ({ onClose }: { onClose: () => void }) => {
  const session = useSession();
  const navigate = useNavigate();
  const { devices } = useBuccanet();
  const others = devices.filter((device) => !device.thisDevice).length;
  const confirm = async () => {
    // A deletion that stopped half way can run again, and each run skips what an earlier one did.
    await deleteThisDevice(session).catch(() => {
      throw new Error(s.unfinished);
    });
    await navigate('/', { replace: true });
  };
  return (
    <ConfirmDialog
      title={s.deleteTitle} confirmLabel={s.deleteDevice} variant="danger" onClose={onClose} onConfirm={confirm}
    >
      <p>{s.leavesRooms}</p>
      <p>{s.relayDeletes}</p>
      <p>{s.browserErases}</p>
      <p className="text-fg">{whatStays(others)}</p>
    </ConfirmDialog>
  );
};

/** The way to delete this device, at the foot of the profile and of the devices. */
export const DeleteDeviceButton = () => {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2 border-t border-line pt-4">
      <Button variant="danger" size="compact" className="w-full" onClick={() => setOpen(true)}>
        {s.deleteDevice}
      </Button>
      <p className="text-caption text-muted">{s.deleteHint}</p>
      {open ? <DeleteDeviceDialog onClose={() => setOpen(false)} /> : null}
    </div>
  );
};
