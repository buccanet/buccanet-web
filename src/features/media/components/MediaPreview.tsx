import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Crop, FileText, Pencil, Plus, RotateCw, Trash2, Undo2, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import type { ChatMessage } from '@/sdk/types';

import { mediaStrings as t } from '../constants/mediaStrings';
import { useMediaSend } from '../hooks/useMediaSend';
import { formatSize } from '@/i18n/units';
import type { PickedItem } from '../utils/prepare';
import { ImageStage, type EditTool } from './ImageStage';

/** The most attachments one message carries. */
export const MAX_ITEMS = 10;

const COLORS = [
  { value: '#ffffff', name: 'white' }, { value: '#111111', name: 'black' }, { value: '#ff4d4f', name: 'red' },
  { value: '#ffd43b', name: 'yellow' }, { value: '#c6f432', name: 'green' }, { value: '#4dabf7', name: 'blue' },
] as const;

interface MediaPreviewProps {
  roomId: string;
  items: PickedItem[];
  onItems: (items: PickedItem[]) => void;
  onAddMore: () => void;
  replyTo?: string;
  onQueued: (message: ChatMessage) => void;
  onClose: () => void;
}

const TOOL = 'grid size-11 place-items-center rounded-full text-media-fg transition hover:bg-media-scrim '
  + 'aria-pressed:bg-accent aria-pressed:text-on-accent';

interface ToolButtonProps {
  icon: typeof X;
  label: string;
  onClick: () => void;
  pressed?: boolean;
}

/** A round button of the preview's bars, pressed while its tool is on. */
const ToolButton = ({ icon, label, onClick, pressed }: ToolButtonProps) => (
  <button type="button" className={TOOL} aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}>
    <Icon icon={icon} />
  </button>
);

/** A file, a video or a sound as the preview shows it: its name and size, or the video itself. */
const ItemView = ({ item }: { item: PickedItem }) => (item.kind === 'video'
  ? <video src={item.url} controls className="max-h-full max-w-full" />
  : (
    <div className="flex flex-col items-center gap-2 text-media-fg">
      <Icon icon={FileText} size="3rem" />
      <p className="text-body">{item.file.name}</p>
      <p className="text-caption opacity-70">{formatSize(item.file.size)}</p>
    </div>
  ));

const TILE = 'relative size-14 shrink-0 overflow-hidden rounded-small border-2';
const TILE_NUMBER = 'absolute start-1 top-1 grid size-5 place-items-center rounded-full bg-accent text-caption '
  + 'text-on-accent';
const ADD_TILE = 'grid size-14 shrink-0 place-items-center rounded-small border-2 border-dashed border-media-fg/50 '
  + 'text-media-fg';
const DIALOG = 'fixed inset-0 z-[70] flex flex-col bg-viewer text-media-fg';
const CAPTION = 'h-11 min-w-0 flex-1 rounded-control bg-media-scrim px-4 text-body text-media-fg outline-none '
  + 'placeholder:text-media-fg/60';
const HD = 'tap-zone h-8 rounded-small border px-2 text-caption font-bold';

interface StripTileProps {
  item: PickedItem;
  position: number;
  count: number;
  current: boolean;
  onPick: (index: number) => void;
}

/** One numbered tile of the strip, framed when it is the item shown. */
const StripTile = ({ item, position, count, current, onPick }: StripTileProps) => (
  <button
    type="button" onClick={() => onPick(position)} aria-label={t.item(position + 1, count)} aria-current={current}
    className={`${TILE} ${current ? 'border-accent' : 'border-transparent'}`}
  >
    {item.kind === 'image'
      ? <img src={item.url} alt="" className="size-full object-cover" />
      : <Icon icon={FileText} />}
    <span className={TILE_NUMBER}>{position + 1}</span>
  </button>
);

interface StripProps {
  items: PickedItem[];
  index: number;
  onPick: (index: number) => void;
  onAdd: () => void;
}

/** The numbered strip of picked items: a tap shows one, and the last tile adds more. */
const Strip = ({ items, index, onPick, onAdd }: StripProps) => (
  <div className="scroll-thin flex gap-2 overflow-x-auto px-3 py-2">
    {items.map((item, position) => (
      <StripTile
        key={item.key} item={item} position={position} count={items.length} current={position === index}
        onPick={onPick}
      />
    ))}
    {items.length < MAX_ITEMS ? (
      <button type="button" onClick={onAdd} aria-label={t.addMore} className={ADD_TILE}>
        <Icon icon={Plus} />
      </button>
    ) : null}
  </div>
);

interface PaletteProps {
  color: string;
  onColor: (color: string) => void;
}

/** The colours of the pen, shown while drawing. */
const Palette = ({ color, onColor }: PaletteProps) => (
  <div role="radiogroup" aria-label={t.draw} className="flex justify-center gap-2 pb-2">
    {COLORS.map((choice) => (
      <button
        key={choice.value} type="button" role="radio" aria-checked={color === choice.value}
        aria-label={t.color(t.colors[choice.name])} onClick={() => onColor(choice.value)}
        className={`size-8 rounded-full border-2 ${color === choice.value ? 'border-accent' : 'border-media-fg/40'}`}
        style={{ background: choice.value }}
      />
    ))}
  </div>
);

interface EditorBarProps {
  item: PickedItem;
  tool: EditTool;
  onTool: (tool: EditTool) => void;
  onChange: (item: PickedItem) => void;
}

/** The tools of a photo: turn, crop, draw, take the last stroke back. */
const EditorBar = ({ item, tool, onTool, onChange }: EditorBarProps) => {
  const edits = item.edits;
  const toggle = (next: EditTool) => onTool(tool === next ? null : next);
  const rotate = () => onChange({ ...item, edits: { rotation: (edits.rotation + 90) % 360, crop: null, strokes: [] } });
  const undo = () => onChange({ ...item, edits: { ...edits, strokes: edits.strokes.slice(0, -1) } });
  return (
    <>
      <ToolButton icon={RotateCw} label={t.rotate} onClick={rotate} />
      <ToolButton
        icon={Crop} label={tool === 'crop' ? t.cropDone : t.crop} pressed={tool === 'crop'}
        onClick={() => toggle('crop')}
      />
      <ToolButton
        icon={Pencil} label={tool === 'draw' ? t.drawDone : t.draw} pressed={tool === 'draw'}
        onClick={() => toggle('draw')}
      />
      {edits.strokes.length > 0 ? <ToolButton icon={Undo2} label={t.undo} onClick={undo} /> : null}
    </>
  );
};

interface HdButtonProps {
  hd: boolean;
  onHd: (hd: boolean) => void;
}

/** The choice to send the items in full quality. */
const HdButton = ({ hd, onHd }: HdButtonProps) => (
  <button
    type="button" aria-pressed={hd} onClick={() => onHd(!hd)} aria-label={hd ? t.hdOff : t.hdOn}
    className={`${HD} ${hd ? 'border-accent bg-accent text-on-accent' : 'border-media-fg/60'}`}
  >
    {t.hd}
  </button>
);

interface PreviewHeaderProps extends HdButtonProps {
  item: PickedItem;
  position: string;
  tool: EditTool;
  onTool: (tool: EditTool) => void;
  onChange: (item: PickedItem) => void;
  onRemove: () => void;
  onClose: () => void;
}

/** The top bar: Close, the item's place, a photo's tools, Remove and the HD choice. */
const PreviewHeader = ({ item, position, tool, onTool, onChange, onRemove, onClose, hd, onHd }: PreviewHeaderProps) => (
  <header className="flex items-center gap-1 p-2">
    <ToolButton icon={X} label={t.close} onClick={onClose} />
    <p className="min-w-0 flex-1 px-2 text-label">{position}</p>
    {item.kind === 'image' ? <EditorBar item={item} tool={tool} onTool={onTool} onChange={onChange} /> : null}
    <ToolButton icon={Trash2} label={t.remove} onClick={onRemove} />
    <HdButton hd={hd} onHd={onHd} />
  </header>
);

interface PreviewStageProps {
  item: PickedItem;
  tool: EditTool;
  color: string;
  onChange: (item: PickedItem) => void;
}

/** The item shown full size: a photo on its editing stage, anything else as its own view. */
const PreviewStage = ({ item, tool, color, onChange }: PreviewStageProps) => (
  <div className="grid min-h-0 flex-1 place-items-center overflow-hidden p-4">
    {item.kind === 'image' ? (
      <ImageStage
        url={item.url} edits={item.edits} tool={tool} color={color} onEdits={(edits) => onChange({ ...item, edits })}
      />
    ) : <ItemView item={item} />}
  </div>
);

interface PreviewFooterProps {
  caption: string;
  onCaption: (caption: string) => void;
  status: string | null;
  count: number;
  onSend: () => void;
}

/** The caption and Send, which shows the progress once the items are on their way. */
const PreviewFooter = ({ caption, onCaption, status, count, onSend }: PreviewFooterProps) => (
  <footer className="flex items-center gap-2 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
    <input
      aria-label={t.caption} placeholder={t.caption} value={caption} className={CAPTION}
      onChange={(event) => onCaption(event.target.value)}
    />
    <Button disabled={status !== null} onClick={onSend}>{status ?? t.send(count)}</Button>
  </footer>
);

/**
 * Before sending: each picked item full size, a photo with its tools, the numbered strip of items, each item's own
 * caption, the HD choice and Send. The items are prepared off the main thread once the person sends.
 */
export const MediaPreview = ({ roomId, items, onItems, onAddMore, replyTo, onQueued, onClose }: MediaPreviewProps) => {
  const [index, setIndex] = useState(0);
  const [hd, setHd] = useState(false);
  const [tool, setTool] = useState<EditTool>(null);
  const [color, setColor] = useState<string>(COLORS[2].value);
  const sending = useMediaSend({ roomId, replyTo, onQueued });
  const item = items[Math.min(index, items.length - 1)];
  if (!item) {
    return null;
  }
  const change = (next: PickedItem) => onItems(items.map((held) => (held.key === next.key ? next : held)));
  const remove = () => {
    const rest = items.filter((held) => held.key !== item.key);
    return rest.length === 0 ? onClose() : onItems(rest);
  };
  const send = () => void sending.send(items, hd).then((sent) => sent && onClose());
  const pick = (next: number) => {
    setIndex(next);
    setTool(null);
  };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t.previewTitle} className={DIALOG}>
      <PreviewHeader
        item={item} position={t.item(index + 1, items.length)} tool={tool} onTool={setTool} onChange={change}
        onRemove={remove} onClose={onClose} hd={hd} onHd={setHd}
      />
      <PreviewStage item={item} tool={tool} color={color} onChange={change} />
      {tool === 'draw' ? <Palette color={color} onColor={setColor} /> : null}
      <Strip items={items} index={index} onPick={pick} onAdd={onAddMore} />
      <PreviewFooter
        caption={item.caption} onCaption={(caption) => change({ ...item, caption })} status={sending.status}
        count={items.length} onSend={send}
      />
      {sending.error ? <p role="alert" className="px-4 pb-3 text-label text-danger">{sending.error}</p> : null}
    </div>,
    document.body,
  );
};
