import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { common } from '@/i18n/common';

import { contactsStrings as s } from '../constants/strings';
import type { FriendNameState } from '../hooks/useFriendName';
import { clock } from '../utils/countdown';
import { SectionTitle } from './SectionTitle';

/** The live name, its countdown and the button that copies it. */
const LiveName = ({ name, left }: { name: string; left: number }) => {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(name).then(() => setCopied(true), () => setCopied(false));
  };
  return (
    <div className="space-y-3 rounded-control border border-accent-fg/40 bg-accent/5 p-4 text-center">
      <p className="break-all font-mono text-display font-semibold text-accent-fg" aria-label={s.friendNameLabel}>
        {name}
      </p>
      <p className="font-mono text-label text-muted">{s.timeLeft(clock(left))}</p>
      <Button variant="outline" size="compact" className="w-full" onClick={() => void copy()}>
        {copied ? common.copied : common.copy}
      </Button>
    </div>
  );
};

/** A one time name a friend types in their app to add this person. */
export const ShareName = ({ name, left, busy, error, create }: FriendNameState) => {
  const expired = name !== null && left === 0;
  return (
    <section className="space-y-3">
      <SectionTitle>{s.shareName}</SectionTitle>
      {name && !expired ? <LiveName key={name.name} name={name.name} left={left} /> : null}
      {expired ? <p className="text-label text-muted" role="status">{s.expired(name.name)}</p> : null}
      <p className="text-caption leading-relaxed text-muted">{s.shareNameHint}</p>
      {name && !expired ? null : (
        <Button className="w-full" disabled={busy} onClick={() => void create()}>
          {expired ? s.newName : s.shareName}
        </Button>
      )}
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
    </section>
  );
};
