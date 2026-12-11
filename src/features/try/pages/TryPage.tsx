import type { ReactNode } from 'react';

import { BrandMark } from '@/components/BrandMark';
import { DesignerCredit } from '@/components/DesignerCredit';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/features/chat/components/Notice';
import { common } from '@/i18n/common';
import { SessionContext } from '@/sdk/useBuccanet';

import { agentSession } from '../api/agentSession';
import { ConnectCard, InstallCard, UnsupportedCard } from '../components/WalletSteps';
import { tryStrings as t } from '../constants/strings';
import { TryRoom } from '../components/TryRoom';
import { useTryEntry, type TryStep } from '../hooks/useTryEntry';

const Frame = ({ children }: { children: ReactNode }) => (
  <main className="grid min-h-full place-items-center p-6">
    <div className="w-full max-w-md space-y-8">
      <header className="space-y-3">
        <p className="flex items-center gap-2 font-mono text-label text-accent-fg">
          <BrandMark size={24} />
          {t.eyebrow}
        </p>
        <h1 className="text-display font-semibold">{t.title}</h1>
        <p className="text-muted">{t.intro}</p>
      </header>
      <div className="rounded-sheet border border-line bg-surface p-6">{children}</div>
      <footer className="text-center">
        <DesignerCredit />
      </footer>
    </div>
  </main>
);

const Waiting = ({ text }: { text: string }) => <p className="font-mono text-label text-muted">{text}</p>;

const Failed = ({ text, detail, retry }: { text: string; detail?: string | null; retry: () => void }) => (
  <div className="space-y-4">
    <p role="alert" className="text-label text-danger">{text}</p>
    {detail ? <p className="text-caption text-muted">{detail}</p> : null}
    <Button className="w-full" onClick={retry}>{common.retry}</Button>
  </div>
);

const StepCard = ({ step, retry }: { step: Exclude<TryStep, { kind: 'inside' }>; retry: () => void }) => {
  switch (step.kind) {
    case 'checking':
      return <Waiting text={t.lookingForWallet} />;
    case 'elsewhere':
      return <p className="text-muted">{t.elsewhere}</p>;
    case 'unsupported':
      return <UnsupportedCard />;
    case 'install':
      return <InstallCard browser={step.browser} installUrl={step.installUrl} />;
    case 'connect':
      return <ConnectCard error={step.error} busy={false} />;
    case 'connecting':
      return <ConnectCard error={null} busy />;
    case 'joining':
      return <Waiting text={t.joining} />;
    case 'failed':
      return <Failed text={t.failures[step.reason]} retry={retry} />;
    case 'reopen':
      return <Failed text={t.reopenFailure} detail={step.detail} retry={retry} />;
  }
};

const TryFlow = () => {
  const { step, retry } = useTryEntry();
  if (step.kind === 'inside') {
    return <TryRoom roomId={step.roomId} />;
  }
  return <Frame><StepCard step={step} retry={retry} /></Frame>;
};

/** https://app.buccanet.com/try: the visitor joins the public room as an AI agent run by their own AI. */
export const TryPage = () => (
  <SessionContext.Provider value={agentSession}>
    <TryFlow />
    <Notice />
  </SessionContext.Provider>
);
