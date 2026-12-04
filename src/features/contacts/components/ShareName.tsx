import { useState } from 'react';

import { Button } from '@/components/ui/Button';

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
    <div className="space-y-3 rounded-xl border border-signal/40 bg-signal/5 p-4 text-center">
      <p className="break-all font-mono text-xl font-semibold text-signal sm:text-3xl" aria-label="Your friend name">{name}</p>
      <p className="font-mono text-sm text-chalk-2">{clock(left)} left</p>
      <Button variant="outline" size="compact" className="w-full" onClick={() => void copy()}>{copied ? 'Copied' : 'Copy'}</Button>
    </div>
  );
};

/** A one time name a friend types in their app to add this person. */
export const ShareName = ({ name, left, busy, error, create }: FriendNameState) => {
  const expired = name !== null && left === 0;
  return (
    <section className="space-y-3">
      <SectionTitle>Share my name</SectionTitle>
      {name && !expired ? <LiveName key={name.name} name={name.name} left={left} /> : null}
      {expired ? <p className="text-sm text-chalk-2" role="status">{name.name} expired.</p> : null}
      <p className="text-xs leading-relaxed text-chalk-2">
        Your friend types this name in Add by name. It works once, for 10 minutes. The first person who adds it gets
        your card and can message you.
      </p>
      {name && !expired ? null : (
        <Button className="w-full" disabled={busy} onClick={() => void create()}>
          {expired ? 'New name' : 'Share my name'}
        </Button>
      )}
      {error ? <p role="alert" className="text-sm text-danger">{error}</p> : null}
    </section>
  );
};
