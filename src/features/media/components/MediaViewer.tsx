import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Download, Share2, X, ZoomIn, ZoomOut } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import type { AttachmentView, ChatMessage } from '@/sdk/types';

import { mediaStrings as t } from '../constants/mediaStrings';
import { useMediaUrl } from '../hooks/useMediaUrl';
import { useZoom } from '../hooks/useZoom';

/** One photo or video of the room, with the message that carries it. */
export interface ViewerItem {
  message: ChatMessage;
  attachment: AttachmentView;
}

interface MediaViewerProps {
  /** The room's photos and videos, oldest first, never empty. */
  items: [ViewerItem, ...ViewerItem[]];
  /** The attachment it opens on; the list holds it. */
  startId: string;
  onClose: () => void;
}

const BUTTON = 'grid size-11 place-items-center rounded-full text-media-fg transition hover:bg-media-scrim '
  + 'disabled:opacity-30';

interface ViewerButtonProps {
  icon: typeof X;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

const ViewerButton = ({ icon, label, onClick, disabled }: ViewerButtonProps) => (
  <button type="button" className={BUTTON} aria-label={label} title={label} onClick={onClick} disabled={disabled}>
    <Icon icon={icon} />
  </button>
);

/** Grows the picture from its bubble to the screen, as one continuous zoom. */
const useGrowFrom = (attachmentId: string) => {
  const stage = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const tile = document.querySelector(`[data-attachment-id="${CSS.escape(attachmentId)}"]`);
    const from = tile?.getBoundingClientRect();
    const to = stage.current?.getBoundingClientRect();
    if (!from || !to || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const scale = Math.min(from.width / to.width, from.height / to.height);
    stage.current?.animate(
      [{ transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.6 }, { transform: 'none', opacity: 1 }],
      { duration: 240, easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    );
    // Only the opening grows; moving between items does not.
  }, [attachmentId]);
  return stage;
};

/** Shares the file through the system's sheet where the browser has one, else saves it. */
const shareOrSave = async (url: string, item: ViewerItem, save: () => void) => {
  const blob = await (await fetch(url)).blob();
  const file = new File([blob], item.attachment.name ?? 'media', { type: item.attachment.mime });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file] }).catch(() => undefined);
  } else {
    save();
  }
};

const saveFile = (url: string, item: ViewerItem) => {
  Object.assign(document.createElement('a'), { href: url, download: item.attachment.name ?? 'media' }).click();
};

type View = ReturnType<typeof useZoom>['view'];

const PICTURE = 'max-h-full max-w-full select-none transition-transform duration-75';

const Picture = ({ item, url, view }: { item: ViewerItem; url: string | null; view: View }) => {
  if (!url) {
    return null;
  }
  if (item.attachment.kind === 'video') {
    return <video src={url} controls autoPlay playsInline className="max-h-full max-w-full" />;
  }
  const style = { transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` };
  return <img src={url} alt={item.message.text} style={style} draggable={false} className={PICTURE} />;
};

/** Escape closes, the arrows move between items. */
const useViewerKeys = (onClose: () => void, go: (by: number) => void) => {
  const latest = useRef({ onClose, go });
  useEffect(() => {
    latest.current = { onClose, go };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const keys: Record<string, () => void> = {
        Escape: latest.current.onClose, ArrowLeft: () => latest.current.go(-1), ArrowRight: () => latest.current.go(1),
      };
      keys[event.key]?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
};

interface HeaderProps {
  item: ViewerItem;
  url: string | null;
  zoomBy: (factor: number) => void;
  onClose: () => void;
}

const ViewerHeader = ({ item, url, zoomBy, onClose }: HeaderProps) => (
  <header className="flex items-center gap-1 p-2">
    <ViewerButton icon={X} label={t.close} onClick={onClose} />
    <p className="min-w-0 flex-1 truncate px-2 text-label">{item.message.authorName}</p>
    <ViewerButton icon={ZoomOut} label={t.zoomOut} onClick={() => zoomBy(1 / 1.5)} />
    <ViewerButton icon={ZoomIn} label={t.zoomIn} onClick={() => zoomBy(1.5)} />
    <ViewerButton
      icon={Share2} label={t.share} disabled={!url}
      onClick={() => url && void shareOrSave(url, item, () => saveFile(url, item))}
    />
    <ViewerButton icon={Download} label={t.save} disabled={!url} onClick={() => url && saveFile(url, item)} />
  </header>
);

const FRAME = 'fixed inset-0 z-[70] flex flex-col bg-viewer text-media-fg';
const STAGE = 'relative grid min-h-0 flex-1 touch-none place-items-center overflow-hidden';

/**
 * A room's photos and videos full screen: it grows from the bubble, zooms with the wheel, a pinch or a double tap,
 * moves to the item before or after with the arrows or a swipe, closes with Escape or a swipe down, and shares or
 * saves the item.
 */
export const MediaViewer = ({ items, startId, onClose }: MediaViewerProps) => {
  const [index, setIndex] = useState(() => Math.max(0, items.findIndex((held) => held.attachment.id === startId)));
  const item = items[index] ?? items[0];
  const stage = useGrowFrom(startId);
  const go = (by: number) => setIndex((held) => Math.min(items.length - 1, Math.max(0, held + by)));
  const zoom = useZoom({ onSwipe: (way) => (way === 'close' ? onClose() : go(way === 'next' ? 1 : -1)) });
  const url = useMediaUrl(item.attachment, true);
  const { reset } = zoom;
  useEffect(reset, [index, reset]);
  useViewerKeys(onClose, go);
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={t.viewer} className={FRAME}>
      <ViewerHeader item={item} url={url} zoomBy={zoom.zoomBy} onClose={onClose} />
      <div ref={stage} className={STAGE} {...zoom.handlers}>
        <Picture item={item} url={url} view={zoom.view} />
      </div>
      <footer className="flex items-center justify-between gap-2 p-2">
        <ViewerButton icon={ChevronLeft} label={t.previous} disabled={index === 0} onClick={() => go(-1)} />
        <p className="line-clamp-2 flex-1 text-center text-label">{item.message.text}</p>
        <ViewerButton icon={ChevronRight} label={t.next} disabled={index === items.length - 1} onClick={() => go(1)} />
      </footer>
    </div>,
    document.body,
  );
};
