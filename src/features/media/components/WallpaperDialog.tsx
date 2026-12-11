import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { common } from '@/i18n/common';

import { mediaStrings as t } from '../constants/mediaStrings';
import {
  BACKGROUNDS,
  BUBBLES,
  setWallpaper,
  useWallpaper,
  wallpaperClass,
  type Wallpaper,
} from '../hooks/useWallpaper';

const PREVIEW = 'space-y-2 rounded-control border border-line bg-canvas p-3';
const INCOMING = 'w-fit max-w-[80%] rounded-bubble bg-bubble px-3 py-2 text-body';
const OWN = 'ms-auto w-fit max-w-[80%] rounded-bubble bg-bubble-own px-3 py-2 text-body';

const swatchClass = (on: boolean): string =>
  `size-12 shrink-0 rounded-control border-2 ${on ? 'border-accent-fg' : 'border-line'}`;

const backgroundClass = (value: string): string => (value === 'none' ? '' : `wall-${value}`);

const bubbleClass = (value: string): string => (value === 'default' ? '' : `bubble-${value}`);

interface SwatchesProps {
  label: string;
  values: readonly string[];
  value: string;
  classOf: (value: string) => string;
  onChange: (value: string) => void;
}

/** One row of choices, each a swatch drawn with the look it gives. */
const Swatches = ({ label, values, value, classOf, onChange }: SwatchesProps) => (
  <div className="space-y-2">
    <p className="text-label font-medium">{label}</p>
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {values.map((choice) => (
        <button
          key={choice} type="button" role="radio" aria-checked={choice === value} aria-label={choice}
          className={`${swatchClass(choice === value)} ${classOf(choice)} bg-canvas`} onClick={() => onChange(choice)}
        >
          <span className="mx-auto block h-4 w-6 rounded-small bg-bubble-own" />
        </button>
      ))}
    </div>
  </div>
);

/** Both bubbles drawn over the chosen look. */
const LookPreview = ({ look }: { look: Wallpaper }) => (
  <div aria-label={t.preview} className={`${PREVIEW} ${wallpaperClass(look)}`}>
    <p className={INCOMING}>{t.previewIncoming}</p>
    <p className={OWN}>{t.previewOwn}</p>
  </div>
);

interface WallpaperDialogProps {
  roomId: string;
  onClose: () => void;
}

/** A room's background and bubble colour on this device, with a preview of both bubbles over it. */
export const WallpaperDialog = ({ roomId, onClose }: WallpaperDialogProps) => {
  const saved = useWallpaper(roomId);
  const [look, setLook] = useState<Wallpaper>(saved);
  const save = () => {
    setWallpaper(roomId, look);
    onClose();
  };
  return (
    <Modal title={t.wallpaperTitle} onClose={onClose}>
      <p className="text-label text-muted">{t.wallpaperHint}</p>
      <LookPreview look={look} />
      <Swatches
        label={t.background} values={BACKGROUNDS} value={look.background} classOf={backgroundClass}
        onChange={(background) => setLook({ ...look, background })}
      />
      <Swatches
        label={t.bubbles} values={BUBBLES} value={look.bubble} classOf={bubbleClass}
        onChange={(bubble) => setLook({ ...look, bubble })}
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setLook({ background: 'none', bubble: 'default' })}>{t.reset}</Button>
        <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
        <Button onClick={save}>{common.save}</Button>
      </div>
    </Modal>
  );
};
