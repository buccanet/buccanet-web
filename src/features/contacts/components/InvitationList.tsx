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

/** The codes of an invitation whose room is gone: its link was revoked or no longer exists. */
const GONE = new Set(['invite_expired', 'not_found']);

const codeOf = (cause: unknown): string | undefined => (cause as { code?: string } | null)?.code;

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** What the person reads in place of an invitation whose room no longer exists. */
const goneText = ({ name, direct }: Invitation): string => (direct ? s.goneDirect(name) : s.goneRoom(name));

interface InvitationRowProps {
  invitation: Invitation;
  /** The invitation's room is gone: the core cleared it, and the list says so in its place. */
  onGone: (invitation: Invitation) => void;
}

/** One invitation with Accept and Decline; an answer the device could not give says why under them. */
const InvitationRow = ({ invitation, onGone }: InvitationRowProps) => {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answer = async (accept: boolean) => {
    setBusy(true);
    setError(null);
    await answerInvitation(session, invitation.letterId, accept).catch((cause: unknown) => {
      if (GONE.has(codeOf(cause) ?? '')) {
        onGone(invitation);
        return session.refreshInvitations();
      }
      setError(messageOf(cause));
      return undefined;
    }).finally(() => setBusy(false));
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

/** Where an invitation whose room is gone stood: what happened, and the way to let it go. */
const GoneRow = ({ invitation, onDismiss }: { invitation: Invitation; onDismiss: () => void }) => (
  <li role="status" className="flex items-center gap-3 rounded-control border border-line bg-raised p-3">
    <span className="min-w-0 flex-1 text-label text-muted">{goneText(invitation)}</span>
    <Button size="small" variant="ghost" onClick={onDismiss}>{s.dismiss}</Button>
  </li>
);

/**
 * Invitations from persons who are not contacts, above the rooms. One whose room was deleted before the person
 * answered leaves the list, and a line says so where it stood until the person dismisses it.
 */
export const InvitationList = () => {
  const state = useBuccanet();
  const [gone, setGone] = useState<Invitation[]>([]);
  const goneIds = new Set(gone.map((held) => held.letterId));
  const open = state.invitations.filter((invitation) => !goneIds.has(invitation.letterId));
  if (open.length === 0 && gone.length === 0) {
    return null;
  }
  const dismiss = (letterId: string) =>
    setGone((held) => held.filter((invitation) => invitation.letterId !== letterId));
  return (
    <ul aria-label={s.invitations} className="space-y-2 border-b border-line p-3">
      {gone.map((invitation) => (
        <GoneRow key={invitation.letterId} invitation={invitation} onDismiss={() => dismiss(invitation.letterId)} />
      ))}
      {open.map((invitation) => (
        <InvitationRow
          key={invitation.letterId} invitation={invitation} onGone={(held) => setGone((all) => [...all, held])}
        />
      ))}
    </ul>
  );
};
