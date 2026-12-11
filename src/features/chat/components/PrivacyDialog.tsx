import { useEffect, useState } from 'react';

import { LegalLinks } from '@/components/LegalLinks';
import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import type { Privacy } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { readPrivacy, savePrivacy } from '../actions';
import { roomDialogStrings as t } from '../constants/roomDialogStrings';

/** The signals a device shares with its rooms, each both ways. */
const SIGNALS: readonly { key: keyof Privacy; label: string; hint: string }[] = [
  { key: 'shareTyping', label: t.typing, hint: t.typingHint },
  { key: 'shareRead', label: t.readPositions, hint: t.readPositionsHint },
  { key: 'sharePresence', label: t.presenceLabel, hint: t.presenceHint },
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
    <Modal title={t.privacyTitle} onClose={onClose}>
      {privacy ? (
        <div className="space-y-4">
          {SIGNALS.map(({ key, label, hint }) => (
            <Toggle
              key={key} label={label} hint={hint} checked={privacy[key]} onChange={(on) => change({ [key]: on })}
            />
          ))}
          <p className="text-caption leading-relaxed text-muted">
            {t.signalsNote}
          </p>
        </div>
      ) : null}
      <p className="text-caption leading-relaxed text-muted">{t.linkPreviews}</p>
      <p className="text-caption leading-relaxed text-muted">
        {t.policyNote}
      </p>
      <LegalLinks />
    </Modal>
  );
};
