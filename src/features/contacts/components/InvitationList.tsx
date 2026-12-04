import { useState } from 'react';

import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import type { Invitation } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { answerInvitation } from '../actions';

const InvitationRow = ({ invitation }: { invitation: Invitation }) => {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const answer = async (accept: boolean) => {
    setBusy(true);
    await answerInvitation(session, invitation.letterId, accept).finally(() => setBusy(false));
  };
  const what = invitation.direct ? 'a direct chat' : invitation.title ? `the room ${invitation.title}` : 'a room';
  return (
    <li className="space-y-2 rounded-xl border border-signal/40 bg-signal/5 p-3">
      <div className="flex items-center gap-2.5">
        <Avatar name={invitation.name} kind={invitation.kind} size={28} />
        <span className="min-w-0 flex-1 text-sm">{invitation.name} invites you to {what}</span>
      </div>
      <div className="flex gap-2">
        <Button size="small" className="flex-1" disabled={busy} onClick={() => void answer(true)}>Accept</Button>
        <Button size="small" className="flex-1" variant="outline" disabled={busy} onClick={() => void answer(false)}>Decline</Button>
      </div>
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
    <ul aria-label="Invitations" className="space-y-2 border-b border-line p-3">
      {state.invitations.map((invitation) => <InvitationRow key={invitation.letterId} invitation={invitation} />)}
    </ul>
  );
};
