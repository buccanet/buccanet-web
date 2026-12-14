import { useState } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import type { Invitation } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { answerInvitation } from '../actions';
import { contactsStrings as s } from '../constants/strings';

/** What the invitation asks the person into: a direct chat, a named room or a room without a title. */
const invitationText = ({ name, direct, title }: Invitation): string => {
  if (direct) {
    return s.invitesDirect(name);
  }
  return title ? s.invitesRoom(name, title) : s.invitesUntitled(name);
};

/** One invitation with Accept and Decline; an answer the device could not give says why under them. */
const InvitationRow = ({ invitation }: { invitation: Invitation }) => {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answer = async (accept: boolean) => {
    setBusy(true);
    setError(null);
    await answerInvitation(session, invitation.letterId, accept)
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)))
      .finally(() => setBusy(false));
  };
  return (
    <li className="space-y-2 rounded-control border border-accent-fg/40 bg-accent/5 p-3">
      <div className="flex items-center gap-3">
        <Avatar name={invitation.name} kind={invitation.kind} size={28} />
        <span className="min-w-0 flex-1 text-label">{invitationText(invitation)}</span>
      </div>
      <div className="flex gap-2">
        <Button size="small" className="flex-1" disabled={busy} onClick={() => void answer(true)}>
          {s.accept}
        </Button>
        <Button size="small" className="flex-1" variant="outline" disabled={busy} onClick={() => void answer(false)}>
          {s.decline}
        </Button>
      </div>
      {error ? <p role="alert" className="text-caption text-danger">{error}</p> : null}
    </li>
  );
};

/** Invitations from persons who are not contacts, above the rooms. */
export const InvitationList = () => {
  const state = useBuccanet();
  if (state.invitations.length === 0) {
    return null;
  }
  return (
    <ul aria-label={s.invitations} className="space-y-2 border-b border-line p-3">
      {state.invitations.map((invitation) => <InvitationRow key={invitation.letterId} invitation={invitation} />)}
    </ul>
  );
};
