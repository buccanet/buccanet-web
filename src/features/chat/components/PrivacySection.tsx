import { useEffect, useState } from 'react';

import { LegalLinks } from '@/components/LegalLinks';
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
export const PrivacySection = () => {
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
    <section aria-label={t.privacyTitle} className="space-y-4">
      <h3 className="text-body font-semibold">{t.privacyTitle}</h3>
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
    </section>
  );
};
