import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { Pause, Play } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import type { AttachmentView } from '@/sdk/types';

import { mediaStrings as t } from '../constants/mediaStrings';
import { useMediaUrl } from '../hooks/useMediaUrl';
import { cycleRate, pauseVoice, playVoice, registerVoice, seekVoice, usePlayback } from '../hooks/useVoicePlayback';
import { formatDuration } from '../utils/format';
import { ProgressRing } from './ProgressRing';

interface VoicePlayerProps {
  attachment: AttachmentView;
  author: string;
}

const SEEK_STEPS: Record<string, number> = { ArrowRight: 0.05, ArrowLeft: -0.05 };

/** A flat line where a recording carries no waveform. */
const FLAT = Array.from({ length: 40 }, () => 40);

interface WaveformProps {
  levels: number[];
  share: number;
  onSeek: (share: number) => void;
}

/** The waveform as bars that fill as the message plays; a press or a drag moves the position. */
const Waveform = ({ levels, share, onSeek }: WaveformProps) => {
  const track = useRef<HTMLDivElement>(null);
  const seekAt = (event: PointerEvent) => {
    const box = track.current?.getBoundingClientRect();
    if (box) {
      onSeek(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)));
    }
  };
  const onKey = (event: KeyboardEvent) => {
    const step = SEEK_STEPS[event.key] ?? 0;
    if (step) {
      event.preventDefault();
      onSeek(Math.min(1, Math.max(0, share + step)));
    }
  };
  return (
    <div
      ref={track} role="slider" tabIndex={0} aria-label={t.position} aria-valuemin={0} aria-valuemax={100}
      aria-valuenow={Math.round(share * 100)} onKeyDown={onKey}
      className="flex h-8 flex-1 cursor-pointer touch-none items-center gap-px"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        seekAt(event);
      }}
      onPointerMove={(event) => event.buttons > 0 && seekAt(event)}
    >
      {levels.map((level, index) => (
        <span
          // The bars of one waveform never move, so their place names them.
          key={index}
          className={`flex-1 rounded-full ${index / levels.length < share ? 'bg-accent-fg' : 'bg-muted/50'}`}
          style={{ height: `${Math.max(12, (level / 255) * 100)}%` }}
        />
      ))}
    </div>
  );
};

/** The player's state: its address, its playback if it is the one playing, and how to start it. */
const useVoice = ({ attachment, author }: VoicePlayerProps) => {
  const url = useMediaUrl(attachment, attachment.state === 'ready' || attachment.state === 'uploading');
  const playback = usePlayback();
  const mine = playback?.attachmentId === attachment.id ? playback : null;
  const durationMs = attachment.durationMs ?? 0;
  const start = () => url && playVoice({ attachmentId: attachment.id, author, url, durationMs });
  const latestStart = useRef(start);
  useEffect(() => {
    latestStart.current = start;
  });
  useEffect(() => registerVoice(attachment.id, () => latestStart.current()), [attachment.id]);
  const share = mine && durationMs > 0 ? mine.positionMs / durationMs : 0;
  return { url, mine, durationMs, start, share };
};

interface PlayButtonProps {
  playing: boolean;
  onPlay: () => void;
}

/** Play, or Pause while this message plays. */
const PlayButton = ({ playing, onPlay }: PlayButtonProps) => (
  <button
    type="button" aria-label={playing ? t.pause : t.play} onClick={playing ? pauseVoice : onPlay}
    className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
  >
    <Icon icon={playing ? Pause : Play} />
  </button>
);

/** The speed of the message playing, which a press cycles. */
const RateButton = ({ rate }: { rate: number }) => (
  <button
    type="button" onClick={cycleRate} aria-label={t.speed(rate)}
    className="h-7 shrink-0 rounded-full bg-raised px-2 text-caption font-semibold"
  >
    {rate}x
  </button>
);

/**
 * A voice message: play and pause, its waveform filling as it plays with a position to drag, its length and the
 * speed. It keeps playing when the person leaves the room, and the next voice message plays after it.
 */
export const VoicePlayer = ({ attachment, author }: VoicePlayerProps) => {
  const { url, mine, durationMs, start, share } = useVoice({ attachment, author });
  return (
    <div
      data-voice-id={attachment.id} role="group" aria-label={t.voiceMessage}
      className="flex w-64 max-w-full items-center gap-2"
    >
      {url ? <PlayButton playing={mine?.playing ?? false} onPlay={start} /> : <ProgressRing attachment={attachment} />}
      <Waveform
        levels={attachment.waveform.length > 0 ? attachment.waveform : FLAT} share={share}
        onSeek={(next) => (mine ? seekVoice(next * durationMs) : start())}
      />
      <span className="w-10 shrink-0 text-end text-caption tabular-nums text-muted">
        {formatDuration(mine ? mine.positionMs : durationMs)}
      </span>
      {mine ? <RateButton rate={mine.rate} /> : null}
    </div>
  );
};
