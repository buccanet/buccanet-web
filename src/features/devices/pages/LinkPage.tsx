import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import { Button } from '@/components/ui/Button';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { joinAsDevice } from '../actions';
import { devicesStrings as s } from '../constants/strings';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The code this browser shows once it asked to join, for the person to compare on the other device. */
const CodeCheck = ({ code }: { code: string }) => (
  <>
    <h1 className="text-display font-semibold">{s.checkCode}</h1>
    <p className="font-mono text-display tracking-widest">{code}</p>
    <p className="text-muted">{s.checkCodeBody}</p>
  </>
);

/** A device link: this browser asks to become a device of the person, and shows the code to check. */
export const LinkPage = () => {
  const { token = '' } = useParams();
  const link = `${window.location.origin}/link/${token}${useLocation().hash}`;
  const session = useSession();
  const state = useBuccanet();
  const navigate = useNavigate();
  const [code, setCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Once the other device hands over the person, this browser lists more than itself.
  useEffect(() => {
    if (code && state.devices.length > 1) {
      void navigate('/');
    }
  }, [code, state.devices, navigate]);
  const ask = () => void joinAsDevice(session, link).then(setCode, (cause: unknown) => setError(messageOf(cause)));
  return (
    <main className="grid min-h-full place-items-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-sheet border border-line bg-surface p-6">
        <p className="font-mono text-label text-accent-fg">{s.pageEyebrow}</p>
        {code ? <CodeCheck code={code} /> : (
          <>
            <h1 className="text-display font-semibold">{s.linkTitle}</h1>
            <p className="text-muted">{s.linkBody}</p>
            <Button className="w-full" onClick={ask}>{s.linkBrowser}</Button>
          </>
        )}
        {error ? <p role="alert" className="text-danger">{error}</p> : null}
      </div>
    </main>
  );
};
