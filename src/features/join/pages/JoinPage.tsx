import { useLocation, useParams } from 'react-router';

import { InviteCard } from '../components/InviteCard';
import { joinStrings as t } from '../constants/strings';
import { useInviteJoin } from '../hooks/useInviteJoin';

const Waiting = () => (
  <>
    <h1 className="text-display font-semibold">{t.waitingTitle}</h1>
    <p className="text-muted">{t.waitingBody}</p>
  </>
);

export const JoinPage = () => {
  const { token = '' } = useParams();
  // The fragment carries the room admins' request keys; the browser never sends it to the relay.
  const invite = `${token}${useLocation().hash}`;
  const { preview, stage, error, ask, name } = useInviteJoin(invite);
  return (
    <main className="grid min-h-full place-items-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-sheet border border-line bg-surface p-6">
        <p className="font-mono text-label text-accent-fg">{t.eyebrow}</p>
        {stage === 'failed' ? <p role="alert" className="text-danger">{error}</p> : null}
        {preview && stage === 'preview' ? (
          <InviteCard preview={preview} invite={invite} name={name} onAsk={() => void ask()} />
        ) : null}
        {stage === 'waiting' ? <Waiting /> : null}
        {!preview && stage === 'preview' ? <p className="text-muted">{t.reading}</p> : null}
      </div>
    </main>
  );
};
