import { useEffect, useState } from 'react';

import { QrCode } from '@/components/ui/QrCode';
import { Toggle } from '@/components/ui/Toggle';
import { safetyNumber, setVerified } from '@/features/rooms/api/roomDetails';
import type { MemberInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { safetyStrings as t } from '../constants/safetyStrings';
import { digitGroups } from '../utils/groups';
import { VerifiedMark } from './VerifiedMark';

const DIGITS = 'grid grid-cols-4 gap-x-3 gap-y-1 rounded-control bg-raised p-3 text-center font-mono text-label '
  + 'tabular-nums';

interface SafetyDigitsProps {
  number: string;
}

/** The safety number in its groups of digits, and on a touch screen the QR code another phone scans. */
const SafetyDigits = ({ number }: SafetyDigitsProps) => (
  <>
    <p aria-label={t.title} className={DIGITS}>
      {digitGroups(number).map((group, index) => <span key={index}>{group}</span>)}
    </p>
    <div className="space-y-1 pointer-fine:hidden">
      <p className="text-caption text-muted">{t.scan}</p>
      <div className="mx-auto w-40"><QrCode value={number} label={t.title} /></div>
    </div>
  </>
);

interface SafetyNumberProps {
  member: MemberInfo;
}

/**
 * A member's safety number in 12 groups of 5 digits, a QR code of it for a phone to scan, and the mark that says the
 * person checked it, shared with the person's devices.
 */
export const SafetyNumber = ({ member }: SafetyNumberProps) => {
  const session = useSession();
  const [number, setNumber] = useState<string | null>(null);
  useEffect(() => {
    void safetyNumber(session, member.deviceId).then(setNumber);
  }, [session, member.deviceId]);
  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-label font-semibold">
        {t.title}
        {member.verified ? <VerifiedMark /> : null}
      </h3>
      <p className="text-caption text-muted">{t.hint(member.name)}</p>
      {number ? <SafetyDigits number={number} /> : <p className="text-caption text-muted">{t.loading}</p>}
      <Toggle
        label={t.markVerified} hint={t.verifiedHint} checked={member.verified ?? false}
        onChange={(verified) => void setVerified(session, member.deviceId, verified)}
      />
    </section>
  );
};
