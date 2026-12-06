import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { decide } from '@/features/chat/actions';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { Snapshot } from '@/sdk/session';
import type { DeviceInfo, DeviceKind, PendingJoin } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { linkDevice, unlinkDevice, waitingDevices } from '../actions';
import { DeleteDeviceButton } from './DeleteDeviceDialog';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** This device shows its own photo. Another device shows the photo of its member in the devices room. */
const devicePhoto = (device: DeviceInfo, state: Snapshot): string | null | undefined => {
  const members = state.rooms.find((room) => room.devices)?.members ?? [];
  return device.thisDevice ? state.me?.photo : members.find((member) => member.deviceId === device.deviceId)?.photo;
};

interface DeviceRowProps {
  device: DeviceInfo;
  kind: DeviceKind;
  photo: string | null | undefined;
  onUnlink: () => void;
}

const DeviceRow = ({ device, kind, photo, onUnlink }: DeviceRowProps) => (
  <li className="flex items-center gap-2.5 py-1">
    <PhotoAvatar name={device.name} kind={kind} photo={photo} size={30} />
    <span className="min-w-0 flex-1 truncate text-sm">
      {device.name}
      {device.thisDevice ? <span className="text-chalk-2"> (this device)</span> : null}
    </span>
    {device.thisDevice ? null : (
      <Button variant="ghost" size="tiny" onClick={onUnlink}>Unlink</Button>
    )}
  </li>
);

const WaitingDevice = ({ request, onLetIn }: { request: PendingJoin; onLetIn: () => void }) => (
  <div className="space-y-2 rounded-xl border border-warn/40 bg-warn/5 p-3">
    <p className="text-sm">
      {request.name} asks to be one of your devices. Its screen shows <span className="font-mono">{request.code}</span>.
    </p>
    <Button size="small" className="w-full" onClick={onLetIn}>The codes match, let it in</Button>
  </div>
);

/** This person's devices, a link that adds one, the devices waiting with their codes, and this device's deletion. */
export const DevicesDialog = ({ onClose }: { onClose: () => void }) => {
  const state = useBuccanet();
  const session = useSession();
  const [note, setNote] = useState<string | null>(null);
  const copyLink = async () => {
    const link = await linkDevice(session);
    await navigator.clipboard.writeText(link).then(
      () => setNote('Device link copied. Open it on the new device, then let it in here once both show the same code.'),
      () => setNote(link),
    );
  };
  const letIn = (request: PendingJoin) => void decide(session, request.roomId, request.requestId, true).then(
    () => setNote('Let in. It becomes one of your devices in a moment.'),
    (cause: unknown) => setNote(messageOf(cause)),
  );
  const unlink = (deviceId: string) =>
    void unlinkDevice(session, deviceId).catch((cause: unknown) => setNote(messageOf(cause)));
  if (!state.me) {
    return null;
  }
  const { kind } = state.me;
  return (
    <Modal title="Devices" onClose={onClose}>
      <ul className="space-y-1">
        {state.devices.map((device) => (
          <DeviceRow
            key={device.deviceId} device={device} kind={kind} photo={devicePhoto(device, state)}
            onUnlink={() => unlink(device.deviceId)}
          />
        ))}
      </ul>
      {waitingDevices(state.pending).map((request) => (
        <WaitingDevice key={request.requestId} request={request} onLetIn={() => letIn(request)} />
      ))}
      <Button className="w-full" onClick={() => void copyLink()}>Link a device</Button>
      {note ? <p className="text-sm text-chalk-2" role="status">{note}</p> : null}
      <DeleteDeviceButton />
    </Modal>
  );
};
