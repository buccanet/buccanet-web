import { useEffect, useState } from 'react';

import { LegalLinks } from '@/components/LegalLinks';
import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import type { Privacy } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { readPrivacy, savePrivacy } from '../actions';

/** The signals a device shares with its rooms, each both ways. */
const SIGNALS: readonly { key: keyof Privacy; label: string; hint: string }[] = [
  { key: 'shareTyping', label: 'Typing', hint: 'Show when you type, and see others type.' },
  { key: 'shareRead', label: 'Read positions', hint: 'Show how far you read, and see how far others read.' },
  { key: 'sharePresence', label: 'Presence', hint: 'Show when you are online, and see who else is.' },
];

/**
 * What this device shares with its rooms, and the app's privacy policy and terms. As in Signal, a signal this device
 * keeps to itself stops showing from others too.
 */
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
          {SIGNALS.map(({ key, label, hint }) => (
            <Toggle
              key={key} label={label} hint={hint} checked={privacy[key]} onChange={(on) => change({ [key]: on })}
            />
          ))}
          <p className="text-xs leading-relaxed text-chalk-2">
            These travel sealed to the members online and the relay keeps none of them.
          </p>
        </div>
      ) : null}
      <p className="text-xs leading-relaxed text-chalk-2">
        The Privacy Policy lists what the relay keeps and for how long. The Terms of Use say what Buccanet allows.
      </p>
      <LegalLinks />
    </Modal>
  );
};
