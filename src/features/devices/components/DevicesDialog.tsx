import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { decide } from '@/features/chat/actions';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { linkDevice, unlinkDevice, waitingDevices } from '../actions';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** This person's devices, a link that adds one, and the devices waiting with their codes. */
export const DevicesDialog = ({ onClose }: { onClose: () => void }) => {
  const state = useBuccanet();
  const session = useSession();
  const [note, setNote] = useState<string | null>(null);
  const waiting = waitingDevices(state.pending);

  const copyLink = async () => {
    const link = await linkDevice(session);
    await navigator.clipboard.writeText(link).then(
      () => setNote('Device link copied. Open it on the new device, then let it in here once both show the same code.'),
      () => setNote(link),
    );
  };
  const letIn = (roomId: string, requestId: string) =>
    void decide(session, roomId, requestId, true).then(() => setNote('Let in. It becomes one of your devices in a moment.'), (cause: unknown) => setNote(messageOf(cause)));
  const unlink = (deviceId: string) => void unlinkDevice(session, deviceId).catch((cause: unknown) => setNote(messageOf(cause)));

  return (
    <Modal title="Devices" onClose={onClose}>
      <ul className="space-y-1">
        {state.devices.map((device) => (
          <li key={device.deviceId} className="flex items-center gap-2.5 py-1">
            <span className="min-w-0 flex-1 truncate text-sm">{device.name}{device.thisDevice ? <span className="text-chalk-2"> (this device)</span> : null}</span>
            {device.thisDevice ? null : <Button variant="ghost" className="h-7 px-2 text-[11px]" onClick={() => unlink(device.deviceId)}>Unlink</Button>}
          </li>
        ))}
      </ul>
      {waiting.map((request) => (
        <div key={request.requestId} className="space-y-2 rounded-xl border border-warn/40 bg-warn/5 p-3">
          <p className="text-sm">{request.name} asks to be one of your devices. Its screen shows <span className="font-mono">{request.code}</span>.</p>
          <Button className="h-8 w-full" onClick={() => letIn(request.roomId, request.requestId)}>The codes match, let it in</Button>
        </div>
      ))}
      <Button className="w-full" onClick={() => void copyLink()}>Link a device</Button>
      {note ? <p className="text-sm text-chalk-2" role="status">{note}</p> : null}
    </Modal>
  );
};
