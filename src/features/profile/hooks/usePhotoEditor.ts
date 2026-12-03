import { useState } from 'react';

import { useSession } from '@/sdk/useBuccanet';

import { removePhoto, setPhoto } from '../actions';
import { squarePhoto } from '../utils/squarePhoto';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** Choosing and removing this device's photo, with what is under way and what went wrong. */
export const usePhotoEditor = () => {
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    await action().catch((cause: unknown) => setError(messageOf(cause))).finally(() => setBusy(false));
  };
  return {
    busy,
    error,
    choose: (file: File) => run(async () => setPhoto(session, await squarePhoto(file))),
    remove: () => run(() => removePhoto(session)),
  };
};
