import { useCallback, useEffect, useState } from 'react';

/**
 * The states of a control running something the person waits for, shared by every button: at rest, running, done
 * and failed. Done and failed show for a moment, then the control rests again.
 */
export type ControlState = 'idle' | 'busy' | 'success' | 'error';

const SHOWN_MS = 1600;

/** Runs a task through a control's states; `run` gives the task's result, or undefined once it failed. */
export const useControlState = () => {
  const [state, setState] = useState<ControlState>('idle');
  useEffect(() => {
    if (state !== 'success' && state !== 'error') {
      return undefined;
    }
    const rest = window.setTimeout(() => setState('idle'), SHOWN_MS);
    return () => window.clearTimeout(rest);
  }, [state]);
  const run = useCallback(async <T>(task: () => Promise<T>): Promise<T | undefined> => {
    setState('busy');
    try {
      const result = await task();
      setState('success');
      return result;
    } catch {
      setState('error');
      return undefined;
    }
  }, []);
  return { state, busy: state === 'busy', run };
};
