/**
 * When the page calls the core for work the person does not wait on at once. Typing, scrolling and taps come first:
 * background reads, such as thumbnails, start when the main thread is idle, two at a time. Work nobody waits for
 * any more is cancelled before it starts, and its result is dropped when it already runs: its promise rejects with
 * the signal's reason, an `AbortError` callers leave aside.
 */

const RUNNING_MAX = 2;
const IDLE_WAIT_MS = 300;

interface Job {
  signal: AbortSignal;
  start: () => void;
}

const waiting: Job[] = [];
let running = 0;

/** Safari has no idle callbacks; there a task after the current one stands for idle time. */
const whenIdle = (run: () => void): void => {
  const idle = window.requestIdleCallback as typeof window.requestIdleCallback | undefined;
  if (idle) {
    window.requestIdleCallback(run, { timeout: IDLE_WAIT_MS });
  } else {
    window.setTimeout(run, 0);
  }
};

const startNext = (): void => {
  while (running < RUNNING_MAX && waiting.length > 0) {
    const job = waiting.shift();
    if (job && !job.signal.aborted) {
      running += 1;
      whenIdle(job.start);
    }
  }
};

/** Runs a background core call in its turn; cancelled while it waits, and its result dropped once `signal` aborts. */
export const inBackground = <T>(task: () => Promise<T>, signal: AbortSignal): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const done = () => {
      running -= 1;
      startNext();
    };
    const start = () => {
      if (signal.aborted) {
        done();
        return;
      }
      task().then(resolve, reject).finally(done);
    };
    signal.addEventListener('abort', () => reject(signal.reason as Error), { once: true });
    waiting.push({ signal, start });
    startNext();
  });

/**
 * A line of calls where only the latest matters, such as a search as the person types: one runs at a time, and a
 * newer call replaces the one waiting, which never runs.
 */
export const latestOnly = () => {
  let busy: Promise<unknown> = Promise.resolve();
  let newest = 0;
  return <T>(task: () => Promise<T>, signal: AbortSignal): Promise<T> => {
    newest += 1;
    const turn = newest;
    const result = busy.then(() => {
      if (signal.aborted || turn !== newest) {
        throw signal.reason ?? new DOMException('Replaced by a newer call', 'AbortError');
      }
      return task();
    });
    busy = result.catch(() => undefined);
    return new Promise<T>((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason as Error), { once: true });
      result.then(resolve, reject);
    });
  };
};

/** True for the rejection of work nobody waits for any more. */
export const abandoned = (cause: unknown): boolean => cause instanceof DOMException && cause.name === 'AbortError';
