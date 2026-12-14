import { useEffect, useState } from 'react';

import { LegalLinks } from '@/components/LegalLinks';
import { ChoiceList, type Choice } from '@/components/ui/ChoiceList';
import { Toggle } from '@/components/ui/Toggle';
import type { Audience, Privacy } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { readPrivacy, savePrivacy } from '../actions';
import { roomDialogStrings as t } from '../constants/roomDialogStrings';

/** The signals a device shares with its rooms, each both ways. */
const SIGNALS: readonly { key: 'shareTyping' | 'shareRead'; label: string; hint: string }[] = [
  { key: 'shareTyping', label: t.typing, hint: t.typingHint },
  { key: 'shareRead', label: t.readPositions, hint: t.readPositionsHint },
];

const AUDIENCES: readonly Choice<Audience>[] = (['everyone', 'contacts', 'nobody'] as const)
  .map((value) => ({ value, label: t.audiences[value] }));

/** What the person shares with an audience, and what the choice made does, said under it. */
interface AudienceChoiceProps {
  label: string;
  hints: Record<Audience, string>;
  value: Audience;
  onChange: (value: Audience) => void;
}

const AudienceChoice = ({ label, hints, value, onChange }: AudienceChoiceProps) => (
  <div className="space-y-1">
    <ChoiceList label={label} choices={AUDIENCES} value={value} onChange={onChange} />
    <p aria-live="polite" className="text-caption text-muted">{hints[value]}</p>
  </div>
);

/** The switches of typing and read positions, then the audiences of online status and the profile photo. */
const SharedChoices = ({ privacy, change }: { privacy: Privacy; change: (patch: Partial<Privacy>) => void }) => (
  <>
    {SIGNALS.map(({ key, label, hint }) => (
      <Toggle key={key} label={label} hint={hint} checked={privacy[key]} onChange={(on) => change({ [key]: on })} />
    ))}
    <AudienceChoice
      label={t.presenceLabel} hints={t.presenceHints} value={privacy.presence}
      onChange={(presence) => change({ presence })}
    />
    <AudienceChoice
      label={t.photoLabel} hints={t.photoHints} value={privacy.photo} onChange={(photo) => change({ photo })}
    />
  </>
);

/**
 * What this device shares with its rooms, and the app's privacy policy and terms. As in Signal, a signal this device
 * keeps to itself stops showing from others too. Online status and the profile photo each go to an audience.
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
          <SharedChoices privacy={privacy} change={change} />
          <p className="text-caption leading-relaxed text-muted">
            {t.signalsNote}
          </p>
        </div>
      ) : null}
      <p className="text-caption leading-relaxed text-muted">{t.linkPreviews}</p>
      <p className="text-caption leading-relaxed text-muted">
        {t.policyNote}
      </p>
      <LegalLinks landmark={false} />
    </section>
  );
};
