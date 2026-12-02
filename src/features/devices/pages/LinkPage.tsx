import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';

import { Button } from '@/components/ui/Button';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { joinAsDevice } from '../actions';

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
  const ask = () => void joinAsDevice(session, link).then(setCode, (cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)));
  return (
    <main className="grid min-h-full place-items-center p-6">
      <div className="w-full max-w-md space-y-5 rounded-[var(--radius)] border border-line bg-ink-2 p-6">
        <p className="font-mono text-sm text-signal">buccanet device</p>
        {code ? (
          <>
            <h1 className="text-2xl font-semibold">Check this code</h1>
            <p className="font-mono text-4xl tracking-widest">{code}</p>
            <p className="text-chalk-2">Your other device shows the same code: let this one in there. Keep this page open.</p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold">Link this browser to your account</h1>
            <p className="text-chalk-2">It becomes one of your devices, with your contacts and direct chats.</p>
            <Button className="w-full" onClick={ask}>Link this browser</Button>
          </>
        )}
        {error ? <p role="alert" className="text-danger">{error}</p> : null}
      </div>
    </main>
  );
};
