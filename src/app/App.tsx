import { useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';

import { Button } from '@/components/ui/Button';
import { ToastHostProvider } from '@/components/ui/toastHost';
import { common } from '@/i18n/common';
import { ChatPage } from '@/features/chat/pages/ChatPage';
import { ContactPage } from '@/features/contacts/pages/ContactPage';
import { LinkPage } from '@/features/devices/pages/LinkPage';
import { JoinPage } from '@/features/join/pages/JoinPage';
import { WelcomePage } from '@/features/onboarding/pages/WelcomePage';
import { TryPage } from '@/features/try/pages/TryPage';
import { personSession } from '@/sdk/session';
import { useBuccanet } from '@/sdk/useBuccanet';

import { appStrings as t } from './strings';
import { useVisualViewport } from './useVisualViewport';

const Gate = () => {
  const state = useBuccanet();
  useEffect(() => {
    void personSession.boot();
  }, []);
  if (state.status === 'loading') {
    return <main className="grid min-h-full place-items-center font-mono text-label text-muted">{t.opening}</main>;
  }
  if (state.status === 'elsewhere') {
    return <main className="grid min-h-full place-items-center p-6 text-center text-muted">{t.elsewhere}</main>;
  }
  if (state.status === 'failed') {
    return <OpenFailed failure={state.failure} />;
  }
  const welcome = state.status === 'needs-device';
  const forgotten = state.failure ?? undefined;
  const unlessWelcome = (page: ReactNode, reason?: string) =>
    (welcome ? <WelcomePage reason={forgotten ?? reason} /> : page);
  return (
    <Routes>
      <Route path="/join/:token" element={unlessWelcome(<JoinPage />, t.joinReason)} />
      <Route path="/contact" element={unlessWelcome(<ContactPage />, t.contactReason)} />
      <Route path="/link/:token" element={unlessWelcome(<LinkPage />, t.linkReason)} />
      <Route path="*" element={unlessWelcome(<Chats />)} />
    </Routes>
  );
};

/** The stored device did not open. It stays in this browser, and the person can try again. */
const OpenFailed = ({ failure }: { failure: string | null }) => (
  <main className="grid min-h-full place-items-center p-6">
    <div role="alert" className="max-w-md space-y-4 text-center">
      <p className="text-danger">{t.openFailed}</p>
      {failure ? <p className="text-label text-muted">{failure}</p> : null}
      <Button onClick={() => void personSession.retry()}>{common.retry}</Button>
    </div>
  </main>
);

const Chats = () => (
  <Routes>
    <Route path="/" element={<ChatPage />} />
    <Route path="/chat/:roomId" element={<ChatPage />} />
    <Route path="/chat/:roomId/m/:messageId" element={<ChatPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

/** The Try it room runs the visitor's agent device; every other page runs the person's own device. */
export const App = () => {
  useVisualViewport();
  return (
    <BrowserRouter>
      <ToastHostProvider>
        <Routes>
          <Route path="/try" element={<TryPage />} />
          <Route path="*" element={<Gate />} />
        </Routes>
      </ToastHostProvider>
    </BrowserRouter>
  );
};
