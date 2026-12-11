import { useState } from 'react';

import { useBuccanet } from '@/sdk/useBuccanet';

import { profileStrings as s } from '../constants/strings';
import { PhotoAvatar } from './PhotoAvatar';
import { ProfileDialog } from './ProfileDialog';

/** Offline while the browser has no network, online once the stream is open, connecting in between. */
const connectionOf = (live: boolean, online: boolean): string => {
  if (!online) {
    return s.offline;
  }
  return live ? s.online : s.connecting;
};

const TRIGGER = '-m-1 flex min-w-0 flex-1 items-center gap-3 rounded-control p-1 text-start transition '
  + 'hover:bg-raised active:bg-line';

/** The person's photo, name and connection, which open the profile. */
export const ProfileButton = () => {
  const { me, live, online } = useBuccanet();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={s.openProfile} className={TRIGGER} onClick={() => setOpen(true)}>
        {me ? <PhotoAvatar name={me.name} kind={me.kind} photo={me.photo} size={36} /> : null}
        <span className="min-w-0">
          <span className="block font-mono text-caption text-accent-fg">{s.wordmark}</span>
          <span className="block truncate text-label text-muted">
            {me?.name} · <span role="status">{connectionOf(live, online)}</span>
          </span>
        </span>
      </button>
      {open ? <ProfileDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
};
