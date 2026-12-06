import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { deleteThisDevice } from '../actions';

/** A deletion that stopped half way can run again, and each run skips what an earlier one did. */
const UNFINISHED = "Deleting this device didn't finish. Try again to pick up where it stopped.";

/** What the person keeps on the other devices, or loses with the last one. */
const whatStays = (others: number): string => {
  if (others === 0) {
    return 'This is your only device. Your contacts and your friend names are deleted with it.';
  }
  const devices = others === 1 ? 'Your other device keeps' : `Your ${others} other devices keep`;
  return `${devices} working. Your rooms and contacts stay on ${others === 1 ? 'it' : 'them'}.`;
};

/** Asks before deleting this device, and says what goes with it and what stays. */
export const DeleteDeviceDialog = ({ onClose }: { onClose: () => void }) => {
  const session = useSession();
  const navigate = useNavigate();
  const { devices } = useBuccanet();
  const others = devices.filter((device) => !device.thisDevice).length;
  const confirm = async () => {
    await deleteThisDevice(session).catch(() => {
      throw new Error(UNFINISHED);
    });
    await navigate('/', { replace: true });
  };
  return (
    <ConfirmDialog
      title="Delete this device?" confirmLabel="Delete this device" variant="danger" onClose={onClose}
      onConfirm={confirm}
    >
      <p>
        This device leaves every room it is in. In a room where you are the only admin, another member becomes admin.
      </p>
      <p>The relay deletes what it holds for this device and refuses it from then on.</p>
      <p>Buccanet erases this device&apos;s keys, rooms and messages from this browser.</p>
      <p className="text-chalk">{whatStays(others)}</p>
    </ConfirmDialog>
  );
};

/** The way to delete this device, at the foot of the profile and of the devices. */
export const DeleteDeviceButton = () => {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-2 border-t border-line pt-4">
      <Button variant="danger" size="compact" className="w-full" onClick={() => setOpen(true)}>
        Delete this device
      </Button>
      <p className="text-xs text-chalk-2">
        This device leaves your rooms. The relay and this browser delete what they hold for it.
      </p>
      {open ? <DeleteDeviceDialog onClose={() => setOpen(false)} /> : null}
    </div>
  );
};
