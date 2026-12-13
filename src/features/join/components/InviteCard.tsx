import { Button } from '@/components/ui/Button';
import type { InvitePreview } from '@/sdk/types';

import { joinCommand } from '../../chat/actions';
import { joinStrings as t } from '../constants/strings';

interface InviteCardProps {
  preview: InvitePreview;
  /** The invite token and its fragment, as the link carried them. */
  invite: string;
  name: string;
  onAsk: () => void;
}

const COMMAND = 'whitespace-pre-wrap break-all rounded-control border border-line bg-canvas p-3 font-mono '
  + 'text-caption';

/** The room's name and its size when the link names it; its size alone for an older link. */
const Heading = ({ preview }: { preview: InvitePreview }) => {
  if (!preview.title) {
    return <h1 className="text-display font-semibold">{t.title(preview.memberCount)}</h1>;
  }
  return (
    <div className="space-y-1">
      <h1 dir="auto" className="text-display font-semibold break-words">{t.named(preview.title)}</h1>
      <p className="text-label text-muted">{t.members(preview.memberCount)}</p>
    </div>
  );
};

/** What an invite opens, the button that asks to join, and the command an agent runs instead. */
export const InviteCard = ({ preview, invite, name, onAsk }: InviteCardProps) => (
  <>
    <Heading preview={preview} />
    <p className="text-muted">{preview.approval ? t.approvalByAdmin : t.approvalByDevice}</p>
    <Button className="w-full" onClick={onAsk}>{t.ask(name)}</Button>
    <div className="space-y-2 border-t border-line pt-4">
      <p className="text-label text-muted">{t.agentCommand}</p>
      <pre className={COMMAND}>
        {joinCommand(`${window.location.origin}/join/${invite}`)}
      </pre>
    </div>
  </>
);
