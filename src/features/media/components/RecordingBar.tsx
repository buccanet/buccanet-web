import { ChevronLeft, Pause, Play, SendHorizontal, Square, Trash2 } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';

import { formatDuration } from '@/i18n/units';

import { mediaStrings as t } from '../constants/mediaStrings';
import type { VoiceRecorder } from '../hooks/useVoiceRecorder';

const LIVE_DOT = 'animate-pulse bg-danger';
const BAR = 'flex min-h-11 flex-1 items-center gap-2 rounded-control border border-line bg-surface px-2';

interface RecordingBarProps {
  recorder: VoiceRecorder;
  onSend: () => void;
}

/** The latest levels, as many bars as fit. */
const LiveWave = ({ levels }: { levels: number[] }) => (
  <span aria-hidden className="flex h-8 min-w-0 flex-1 items-center justify-end gap-px overflow-hidden">
    {levels.slice(-60).map((level, index) => (
      // The bars only move along, so their place names them.
      <span
        key={index}
        className="w-1 shrink-0 rounded-full bg-accent-fg"
        style={{ height: `${Math.max(10, level * 100)}%` }}
      />
    ))}
  </span>
);

/** The recording to play back once it is under review, else the live waveform. */
const Sound = ({ recorder }: { recorder: VoiceRecorder }) => (recorder.phase === 'review' && recorder.review
  ? <audio src={recorder.review.url} controls className="h-9 min-w-0 flex-1" />
  : <LiveWave levels={recorder.levels} />);

/** The hint to slide left, shown while the microphone is held. */
const SlideHint = () => (
  <span className="flex shrink-0 items-center gap-1 text-caption text-muted">
    <Icon icon={ChevronLeft} size="0.875rem" />
    {t.slideCancel}
  </span>
);

/** Pause or Resume, then Stop to review, offered once the recording is locked. */
const LockedControls = ({ recorder }: { recorder: VoiceRecorder }) => {
  const { phase } = recorder;
  if (phase !== 'locked' && phase !== 'paused') {
    return null;
  }
  return (
    <>
      {phase === 'locked' ? <IconButton icon={Pause} label={t.pause} onClick={recorder.pause} /> : null}
      {phase === 'paused' && recorder.interrupted !== 'ended' ? (
        <IconButton icon={Play} label={t.resume} onClick={recorder.resume} />
      ) : null}
      <IconButton icon={Square} label={t.stop} onClick={() => void recorder.toReview()} />
    </>
  );
};

const labelOf = ({ phase }: VoiceRecorder): string => {
  if (phase === 'paused') {
    return t.paused;
  }
  return phase === 'recording' ? t.recording : t.locked;
};

/**
 * In place of the field while a voice message records: the timer and the live waveform; while it is held, the
 * hint to slide left; once locked, Pause and Resume, Stop to review, Discard and Send; in review, the recording to
 * play before sending.
 */
export const RecordingBar = ({ recorder, onSend }: RecordingBarProps) => {
  const holding = recorder.phase === 'recording';
  return (
    <div role="status" aria-label={labelOf(recorder)} className={BAR}>
      {holding ? null : <IconButton icon={Trash2} label={t.discard} onClick={recorder.cancel} />}
      <span
        aria-hidden
        className={`size-2 shrink-0 rounded-full ${recorder.phase === 'paused' ? 'bg-muted' : LIVE_DOT}`}
      />
      <span className="w-10 shrink-0 text-label tabular-nums">{formatDuration(recorder.elapsedMs)}</span>
      <Sound recorder={recorder} />
      {holding ? <SlideHint /> : null}
      <LockedControls recorder={recorder} />
      {holding ? null : <IconButton icon={SendHorizontal} label={t.sendVoice} onClick={onSend} />}
    </div>
  );
};
