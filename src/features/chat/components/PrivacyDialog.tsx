import { useEffect, useState } from 'react';

import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import type { Privacy } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { readPrivacy, savePrivacy } from '../actions';

/** What this device shares with its rooms. As in Signal, what you do not share you do not see. */
export const PrivacyDialog = ({ onClose }: { onClose: () => void }) => {
  const session = useSession();
  const [privacy, setPrivacy] = useState<Privacy | null>(null);
  useEffect(() => {
    void readPrivacy(session).then(setPrivacy);
  }, [session]);
  const change = (patch: Partial<Privacy>) => {
    if (!privacy) {
      return;
    }
    const next = { ...privacy, ...patch };
    setPrivacy(next);
    void savePrivacy(session, next);
  };
  return (
    <Modal title="Privacy" onClose={onClose}>
      {privacy ? (
        <div className="space-y-4">
          <Toggle label="Typing" hint="Show when you type, and see others type." checked={privacy.shareTyping} onChange={(on) => change({ shareTyping: on })} />
          <Toggle label="Read positions" hint="Show how far you read, and see how far others read." checked={privacy.shareRead} onChange={(on) => change({ shareRead: on })} />
          <Toggle label="Presence" hint="Show when you are online, and see who else is." checked={privacy.sharePresence} onChange={(on) => change({ sharePresence: on })} />
          <p className="text-xs leading-relaxed text-chalk-2">
            These travel sealed to the members online and the relay keeps none of them.
          </p>
        </div>
      ) : null}
    </Modal>
  );
};
