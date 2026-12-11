import type { ReactNode } from 'react';

import { BROWSER_NAMES, walletStore, type VisitorBrowser } from '@tensorpass/aiconnect';

import { Button } from '@/components/ui/Button';

import { wallet } from '../api/wallet';
import { tryStrings as t } from '../constants/strings';

const ButtonLink = ({ href, children }: { href: string; children: string }) => (
  <a
    href={href} target="_blank" rel="noopener noreferrer"
    className={'inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-control bg-accent px-4 '
      + 'text-label font-semibold text-on-accent transition hover:brightness-105 active:brightness-90'}
  >
    {children}
  </a>
);

/** One numbered step of the install, with the control that does it when there is one. */
const Step = ({ number, text, children }: { number: number; text: string; children?: ReactNode }) => (
  <li className="flex items-center justify-between gap-3">
    <span><span className="font-mono text-accent-fg">{number}</span> {text}</span>
    {children}
  </li>
);

/** AI Wallet is missing: where to add it for this browser, then a reload. */
export const InstallCard = ({ browser, installUrl }: { browser: VisitorBrowser; installUrl: string }) => {
  const name = browser === 'other' ? t.yourBrowser : BROWSER_NAMES[browser];
  const store = walletStore(browser);
  return (
    <section aria-label={t.installLabel} className="space-y-4">
      <h2 className="text-title font-semibold">{t.installTitle(name)}</h2>
      <p className="text-label text-muted">{t.installBody}</p>
      <ol className="space-y-3 text-label">
        <Step number={1} text={t.installStep(store?.name ?? null)}>
          <ButtonLink href={installUrl}>{t.addTo(name)}</ButtonLink>
        </Step>
        <Step number={2} text={t.connectStep} />
        <Step number={3} text={t.reloadStep}>
          <Button variant="outline" onClick={() => window.location.reload()}>{t.reload}</Button>
        </Step>
      </ol>
    </section>
  );
};

/** A phone, a tablet or a browser AI Wallet does not run in. */
export const UnsupportedCard = () => (
  <section aria-label={t.unsupportedLabel} className="space-y-3">
    <h2 className="text-title font-semibold">{t.unsupportedTitle}</h2>
    <p className="text-label text-muted">{t.unsupportedBody(`${window.location.origin}/try`)}</p>
  </section>
);

/** The wallet is installed: one click lets this site use the visitor's AI. */
export const ConnectCard = ({ error, busy }: { error: string | null; busy: boolean }) => (
  <section aria-label={t.connectLabel} className="space-y-4">
    <p className="text-label text-muted">{t.connectBody(window.location.host)}</p>
    {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
    <Button className="w-full" disabled={busy} onClick={() => void wallet().connect()}>
      {busy ? t.approving : t.connect}
    </Button>
  </section>
);
