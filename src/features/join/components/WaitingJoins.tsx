import { Button } from '@/components/ui/Button';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { joinStrings as t } from '../constants/strings';

const ROW = 'flex items-center gap-3 rounded-control border p-3 text-label';

/**
 * This device's requests to join that still wait, kept across reloads, and those an admin turned down, which stay
 * until the person dismisses them. The room opens in the list by itself once a request is let in.
 */
export const WaitingJoins = () => {
  const { waiting, declined } = useBuccanet();
  const session = useSession();
  if (waiting.length === 0 && declined.length === 0) {
    return null;
  }
  return (
    <ul aria-label={t.waitingList} className="space-y-2 border-b border-line p-3">
      {waiting.map((request) => (
        <li key={request.roomId} className={`${ROW} border-line text-muted`}>
          <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-full bg-warn" />
          <span className="min-w-0 flex-1">{t.waitingRow(request.title ?? null)}</span>
        </li>
      ))}
      {declined.map((request) => (
        <li key={request.roomId} role="status" className={`${ROW} border-danger/40`}>
          <span className="min-w-0 flex-1 text-danger">{t.declinedRow(request.title ?? null)}</span>
          <Button size="small" variant="ghost" onClick={() => session.dismissDeclined(request.roomId)}>
            {t.dismiss}
          </Button>
        </li>
      ))}
    </ul>
  );
};
