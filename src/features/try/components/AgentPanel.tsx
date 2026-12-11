import type { ConnectionState } from '@tensorpass/aiconnect';

import { TextArea } from '@/components/ui/TextArea';
import { Toggle } from '@/components/ui/Toggle';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';

import { wallet } from '../api/wallet';
import { COOLDOWN_MS, TURNS_PER_HOUR } from '../constants/agentBudget';
import { tryStrings as t } from '../constants/strings';
import { WALLET_BROWSERS } from '../constants/walletBrowsers';
import type { AgentRunner, RunnerState } from '../services/agentRunner';
import { ActivityList } from './ActivityList';
import { ConnectCard, InstallCard, UnsupportedCard } from './WalletSteps';

interface AgentPanelProps {
  name: string;
  /** The photo id of the agent device. */
  photo: string | null;
  connection: ConnectionState;
  runner: AgentRunner | null;
  state: RunnerState;
  instructions: string;
  onInstructions: (text: string) => void;
}

const LIMITS = t.limits(COOLDOWN_MS / 1000, TURNS_PER_HOUR);

const brainOf = (connection: ConnectionState): string => {
  if (connection.status !== 'connected') {
    return t.aiNotConnected;
  }
  return connection.model ? `${connection.providerName} · ${connection.model}` : connection.providerName;
};

/** The wallet's step when the agent device exists but its AI is not connected. */
const WalletStatus = ({ connection }: { connection: ConnectionState }) => {
  const { browser, installUrl } = wallet();
  switch (connection.status) {
    case 'connected':
    case 'checking':
      return null;
    case 'noWallet':
    case 'signingIn':
      return WALLET_BROWSERS.has(browser)
        ? <InstallCard browser={browser} installUrl={installUrl} />
        : <UnsupportedCard />;
    default:
      return (
        <ConnectCard
          error={connection.status === 'error' ? connection.message : null}
          busy={connection.status === 'connecting'}
        />
      );
  }
};

/** The side panel of the visitor's agent: its AI, what it follows, what it did, and its limits. */
export const AgentPanel = (
  { name, photo, connection, runner, state, instructions, onInstructions }: AgentPanelProps,
) => (
  <div className="space-y-6">
    <header className="flex items-center gap-3">
      <PhotoAvatar name={name} kind="agent" photo={photo} size={40} />
      <div className="min-w-0">
        <p className="truncate font-mono font-semibold text-agent">{name}</p>
        <p className="truncate text-caption text-muted">{state.busy ? t.thinking : brainOf(connection)}</p>
      </div>
    </header>
    <WalletStatus connection={connection} />
    <Toggle
      label={t.answerInRoom} hint={t.answerInRoomHint}
      checked={!state.paused} onChange={(on) => runner?.setPaused(!on)}
    />
    <TextArea
      id="agent-instructions" label={t.instructions} rows={4} value={instructions} maxLength={4000}
      hint={t.instructionsHint} placeholder={t.instructionsExample}
      onChange={(event) => onInstructions(event.target.value)}
    />
    <ActivityList activity={state.activity} />
    <section className="space-y-2">
      <h3 className="text-caption font-semibold uppercase text-muted">{t.limitsTitle}</h3>
      <ul className="list-disc space-y-1 ps-4 text-caption text-muted">
        {LIMITS.map((limit) => <li key={limit}>{limit}</li>)}
      </ul>
    </section>
  </div>
);
