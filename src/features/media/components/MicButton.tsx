import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { Lock, Mic } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';

import { mediaStrings as t } from '../constants/mediaStrings';
import type { VoiceRecorder } from '../hooks/useVoiceRecorder';

/** A slide this far to the left cancels the recording; this far up locks it. */
const CANCEL_PX = 100;
const LOCK_PX = 70;

const BUTTON = 'grid size-11 shrink-0 touch-none place-items-center rounded-full bg-accent text-on-accent transition '
  + 'active:scale-110';

const LOCK_HINT = 'absolute bottom-full start-1/2 mb-2 grid h-16 w-9 -translate-x-1/2 rtl:translate-x-1/2 '
  + 'place-items-center rounded-full bg-raised text-muted';

interface MicButtonProps {
  recorder: VoiceRecorder;
  onSend: () => void;
}

/** The pointer gestures of the held microphone: down records, a slide cancels or locks, up sends. */
const useMicGestures = ({ recorder, onSend }: MicButtonProps) => {
  const start = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    start.current = { x: event.clientX, y: event.clientY };
    void recorder.begin();
  };
  const onPointerMove = (event: PointerEvent) => {
    const from = start.current;
    if (!from || recorder.phase !== 'recording') {
      return;
    }
    if (from.x - event.clientX > CANCEL_PX) {
      start.current = null;
      recorder.cancel();
    } else if (from.y - event.clientY > LOCK_PX) {
      start.current = null;
      recorder.lock();
    }
  };
  const onPointerUp = () => {
    if (start.current && recorder.phase === 'recording') {
      onSend();
    }
    start.current = null;
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
};

/**
 * The microphone: held, it records; let go, it sends. Slid to the left it cancels, slid up it locks, so the person
 * can let go and keep recording.
 */
export const MicButton = ({ recorder, onSend }: MicButtonProps) => {
  const gestures = useMicGestures({ recorder, onSend });
  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.key === 'Enter' || event.key === ' ') && recorder.phase === 'idle') {
      event.preventDefault();
      void recorder.begin().then(recorder.lock);
    }
  };
  return (
    <div className="relative">
      {recorder.phase === 'recording' ? (
        <span className={LOCK_HINT} title={t.lockHint}>
          <Icon icon={Lock} size="1rem" />
        </span>
      ) : null}
      <button
        type="button" aria-label={t.record} title={t.record} className={BUTTON} onKeyDown={onKeyDown} {...gestures}
      >
        <Icon icon={Mic} />
      </button>
    </div>
  );
};
