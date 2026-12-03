import { useState } from 'react';

import { useBuccanet } from '@/sdk/useBuccanet';

import { PhotoAvatar } from './PhotoAvatar';
import { ProfileDialog } from './ProfileDialog';

/** The person's photo, name and connection, which open the profile. */
export const ProfileButton = () => {
  const { me, live } = useBuccanet();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Your profile"
        className="-m-1 flex min-w-0 flex-1 items-center gap-2.5 rounded-xl p-1 text-left transition hover:bg-ink-3"
        onClick={() => setOpen(true)}
      >
        {me ? <PhotoAvatar name={me.name} kind={me.kind} photo={me.photo} size={36} /> : null}
        <span className="min-w-0">
          <span className="block font-mono text-xs text-signal">buccanet</span>
          <span className="block truncate text-sm text-chalk-2">{me?.name} {live ? '· online' : '· connecting'}</span>
        </span>
      </button>
      {open ? <ProfileDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
};
