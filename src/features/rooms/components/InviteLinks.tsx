import { useCallback, useEffect, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { formatFromNow } from '@/i18n/dates';
import type { InviteLinkInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { inviteLinks, revokeInvite } from '../api/invites';
import { roomInfoStrings as t } from '../constants/roomInfoStrings';

/** The token a link opens with, short enough to tell the links apart. */
const tokenOf = (link: string): string => link.split('/join/')[1]?.split('#')[0]?.slice(0, 12) ?? link;

const expiry = (invite: InviteLinkInfo): string => formatFromNow(Date.parse(invite.expiresAt), Date.now());

const LinkRow = ({ invite, onRevoke }: { invite: InviteLinkInfo; onRevoke: () => void }) => (
  <li className="flex items-center gap-3">
    <div className="min-w-0 flex-1">
      <p className="truncate font-mono text-caption">{tokenOf(invite.link)}…</p>
      <p className="text-caption text-muted">{t.linkExpires(expiry(invite))}</p>
    </div>
    <Button size="small" variant="danger" onClick={onRevoke}>{t.revoke}</Button>
  </li>
);

/**
 * For an admin, the invite links this device made for the room that still work, each with Revoke, which asks
 * first: whoever opens a revoked link is told it no longer works.
 */
export const InviteLinks = ({ roomId }: { roomId: string }) => {
  const session = useSession();
  const [links, setLinks] = useState<InviteLinkInfo[]>([]);
  const [revoking, setRevoking] = useState<InviteLinkInfo | null>(null);
  const load = useCallback(() => inviteLinks(session, roomId).then(setLinks), [session, roomId]);
  useEffect(() => {
    void load();
  }, [load]);
  const revoke = async (invite: InviteLinkInfo) => {
    await revokeInvite(session, roomId, invite.inviteId);
    await load();
  };
  return (
    <section className="space-y-2">
      <h3 className="text-label font-semibold">{t.inviteLinks}</h3>
      {links.length === 0 ? <p className="text-label text-muted">{t.noInviteLinks}</p> : (
        <ul className="space-y-2">
          {links.map((invite) => (
            <LinkRow key={invite.inviteId} invite={invite} onRevoke={() => setRevoking(invite)} />
          ))}
        </ul>
      )}
      {revoking ? (
        <ConfirmDialog
          title={t.revokeTitle} confirmLabel={t.revoke} variant="danger" onConfirm={() => revoke(revoking)}
          onClose={() => setRevoking(null)}
        >
          <p className="text-label text-muted">{t.revokeBody}</p>
        </ConfirmDialog>
      ) : null}
    </section>
  );
};
