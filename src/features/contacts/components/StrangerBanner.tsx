import { useState } from 'react';
import { UserRound } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { ReportDialog } from '@/features/report/components/ReportDialog';
import type { ReportTarget } from '@/features/report/utils/reportTarget';
import { useSession } from '@/sdk/useBuccanet';

import { addContact } from '../actions';
import { contactsStrings as s } from '../constants/strings';
import { BlockDialog } from './BlockDialog';

/** The other person of a direct chat, by its person id and the name the person's rooms know it by. */
export interface Person {
  personId: string;
  name: string;
}

const BANNER = 'flex flex-wrap items-center gap-3 border-b border-line bg-raised px-4 py-3';

/**
 * At the top of a direct chat with a person who is not a contact: a calm note, the way to add them, and Block,
 * whose dialog offers to report too. It goes once the person is added.
 */
export const StrangerBanner = ({ roomId, peer }: { roomId: string; peer: Person }) => {
  const session = useSession();
  const [blocking, setBlocking] = useState(false);
  const [reporting, setReporting] = useState(false);
  const target: ReportTarget = { name: peer.name, subject: peer.personId, personId: peer.personId, roomId };
  const [error, setError] = useState<string | null>(null);
  const add = () => void addContact(session, peer.personId).catch((cause: unknown) => setError(String(cause)));
  return (
    <section aria-label={s.strangerTitle} className={BANNER}>
      <Icon icon={UserRound} className="text-muted" />
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-label font-semibold">{s.strangerTitle}</p>
        <p className="text-caption text-muted">{s.strangerBody(peer.name)}</p>
        {error ? <p role="alert" className="text-caption text-danger">{error}</p> : null}
      </div>
      <div className="ms-auto flex gap-2">
        <Button size="small" onClick={add}>{s.strangerAdd}</Button>
        <Button size="small" variant="danger" onClick={() => setBlocking(true)}>{s.strangerBlock}</Button>
      </div>
      {blocking ? (
        <BlockDialog
          personId={peer.personId} name={peer.name} onClose={() => setBlocking(false)}
          onReport={() => {
            setBlocking(false);
            setReporting(true);
          }}
        />
      ) : null}
      {reporting ? <ReportDialog target={target} onClose={() => setReporting(false)} /> : null}
    </section>
  );
};
