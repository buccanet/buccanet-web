import { Pause, Play, X } from 'lucide-react';

import { IconButton } from '@/components/ui/IconButton';
import { Toast } from '@/components/ui/toastHost';
import { formatDuration } from '@/i18n/units';

import { mediaStrings as t } from '../constants/mediaStrings';
import { cycleRate, pauseVoice, resumeVoice, stopVoice, usePlayback } from '../hooks/useVoicePlayback';

const BAR = 'enter-overlay flex max-w-md items-center gap-2 rounded-menu border border-line bg-surface px-2 '
  + 'shadow-overlay';
const RATE = 'h-7 rounded-full bg-raised px-2 text-caption font-semibold';

/** The voice message playing, above the message field, so it goes on while the person reads elsewhere. */
export const MiniPlayer = () => {
  const playback = usePlayback();
  if (!playback) {
    return null;
  }
  return (
    <Toast role="region" aria-label={t.nowPlaying} className={BAR}>
      <IconButton
        icon={playback.playing ? Pause : Play} label={playback.playing ? t.pause : t.play}
        onClick={playback.playing ? pauseVoice : resumeVoice}
      />
      <span className="min-w-0 flex-1 truncate text-label">{t.voiceMessage} · {playback.author}</span>
      <span className="text-caption tabular-nums text-muted">
        {formatDuration(playback.positionMs)} / {formatDuration(playback.durationMs)}
      </span>
      <button type="button" onClick={cycleRate} aria-label={t.speed(playback.rate)} className={RATE}>
        {playback.rate}x
      </button>
      <IconButton icon={X} label={t.close} onClick={stopVoice} />
    </Toast>
  );
};
