import { useLocation, useParams } from 'react-router';

import { Button } from '@/components/ui/Button';

import { InviteCard } from '../components/InviteCard';
import { joinStrings as t } from '../constants/strings';
import { useInviteJoin } from '../hooks/useInviteJoin';

/** A link to a room this device is in already: its name when the link carries it, and the way in. */
const AlreadyIn = ({ title, onOpen }: { title: string | null; onOpen: () => void }) => (
  <>
    <h1 className="text-display font-semibold">{t.alreadyIn}</h1>
    {title ? <p dir="auto" className="text-muted">{title}</p> : null}
    <Button className="w-full" onClick={onOpen}>{t.open}</Button>
  </>
);

/** The request waits: for an admin of the room the link names, or of a room without a name. */
const Waiting = ({ title }: { title: string | null }) => (
  <>
    <h1 className="text-display font-semibold">{title ? t.waitingFor(title) : t.waitingTitle}</h1>
    <p className="text-muted">{t.waitingBody}</p>
  </>
);

/** The page an invite link opens: the room it leads to and the way to ask in, or to open it when already in. */
export const JoinPage = () => {
  const { token = '' } = useParams();
  // The fragment carries the room admins' request keys; the browser never sends it to the relay.
  const invite = `${token}${useLocation().hash}`;
  const { preview, stage, error, ask, open, name } = useInviteJoin(invite);
  const showing = preview && stage === 'preview' ? preview : null;
  return (
    <main className="grid min-h-full place-items-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-sheet border border-line bg-surface p-6">
        <p className="font-mono text-label text-accent-fg">{t.eyebrow}</p>
        {stage === 'failed' || stage === 'declined' ? <p role="alert" className="text-danger">{error}</p> : null}
        {showing?.joined ? <AlreadyIn title={showing.title} onOpen={open} /> : null}
        {showing && !showing.joined ? (
          <InviteCard preview={showing} invite={invite} name={name} onAsk={() => void ask()} />
        ) : null}
        {stage === 'waiting' ? <Waiting title={preview?.title ?? null} /> : null}
        {!preview && stage === 'preview' ? <p className="text-muted">{t.reading}</p> : null}
      </div>
    </main>
  );
};
