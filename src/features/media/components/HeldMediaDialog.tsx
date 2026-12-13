import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { VList } from 'virtua';

import { Button } from '@/components/ui/Button';
import { CheckMark } from '@/components/ui/CheckMark';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { useControlState } from '@/components/ui/useControlState';
import { common } from '@/i18n/common';
import { formatMoment } from '@/i18n/dates';
import type { DeviceSession } from '@/sdk/session';
import { useSession } from '@/sdk/useBuccanet';

import { mediaBytes } from '../api/media';
import { heldMedia, type HeldMedia } from '../api/gallery';
import { mediaStrings as t } from '../constants/mediaStrings';
import { useMediaUrl } from '../hooks/useMediaUrl';

/** Cells per row, and the most items one pick adds, as the preview takes them. */
const COLUMNS = 4;
const MOST = 10;

const CELL = 'relative aspect-square overflow-hidden rounded-small bg-raised focus-visible:outline-offset-[-2px]';

interface CellProps {
  item: HeldMedia;
  chosen: boolean;
  onToggle: () => void;
}

/** One photo or video by its thumbnail alone, so no original is decoded for the grid. */
const Cell = ({ item, chosen, onToggle }: CellProps) => {
  const url = useMediaUrl(item.attachment, false);
  const video = item.attachment.kind === 'video';
  const label = t.heldPick(video ? t.heldVideo : t.heldPhoto, formatMoment(new Date(item.at), new Date()));
  return (
    <button type="button" role="checkbox" aria-checked={chosen} aria-label={label} className={CELL} onClick={onToggle}>
      {url ? <img src={url} alt="" className="size-full object-cover" loading="lazy" decoding="async" /> : null}
      {video ? <Icon icon={Play} className="absolute start-1.5 bottom-1.5 text-media-fg" /> : null}
      <span className="absolute end-1.5 top-1.5"><CheckMark on={chosen} shape="round" /></span>
    </button>
  );
};

/** The rows of the grid, cut from the list so the virtual list draws only those in sight. */
const rowsOf = (items: HeldMedia[]): HeldMedia[][] => Array.from(
  { length: Math.ceil(items.length / COLUMNS) },
  (_, row) => items.slice(row * COLUMNS, (row + 1) * COLUMNS),
);

interface GridProps {
  items: HeldMedia[];
  chosen: string[];
  onToggle: (id: string) => void;
}

/** Rows a grid shows whole before it scrolls and draws only the rows in sight. */
const ROWS_IN_SIGHT = 4;

/** The grid, four to a row: as tall as its rows when they fit, else a virtual list of the rows in sight. */
const Grid = ({ items, chosen, onToggle }: GridProps) => {
  const rows = rowsOf(items).map((row) => (
    <div key={row[0]?.attachment.id} className="grid grid-cols-4 gap-1 pb-1">
      {row.map((item) => (
        <Cell
          key={item.attachment.id} item={item} chosen={chosen.includes(item.attachment.id)}
          onToggle={() => onToggle(item.attachment.id)}
        />
      ))}
    </div>
  ));
  if (rows.length <= ROWS_IN_SIGHT) {
    return <div>{rows}</div>;
  }
  return <VList className="scroll-thin" style={{ height: 'min(60dvh, 26rem)' }}>{rows}</VList>;
};

/** The file extension a type names, such as `jpeg` for `image/jpeg`. */
const extensionOf = (mime: string): string => mime.split('/')[1]?.split(';')[0] ?? 'bin';

/** The chosen items as files for the preview, read from the media store. */
const filesOf = async (session: DeviceSession, items: HeldMedia[]): Promise<File[]> => {
  const files = await Promise.all(items.map(async ({ attachment }) => {
    const bytes = await mediaBytes(session, attachment.id);
    const name = attachment.name ?? `${attachment.kind}-${attachment.id.slice(0, 8)}.${extensionOf(attachment.mime)}`;
    return bytes ? new File([bytes as Uint8Array<ArrayBuffer>], name, { type: attachment.mime }) : null;
  }));
  return files.filter((file): file is File => file !== null);
};

interface HeldMediaDialogProps {
  onFiles: (files: File[]) => void;
  onClose: () => void;
}

/**
 * The photos and videos this device already holds, from every room, newest first, in a grid that draws only the
 * rows in sight and shows thumbnails alone. Up to ten chosen go to the preview, beside what the file chooser adds.
 */
export const HeldMediaDialog = ({ onFiles, onClose }: HeldMediaDialogProps) => {
  const session = useSession();
  const [items, setItems] = useState<HeldMedia[] | null>(null);
  const [chosen, setChosen] = useState<string[]>([]);
  const { state, run } = useControlState();
  useEffect(() => {
    void heldMedia(session).then(setItems);
  }, [session]);
  const toggle = (id: string) => setChosen((held) => (held.includes(id)
    ? held.filter((kept) => kept !== id)
    : [...held, id].slice(-MOST)));
  const add = () => void run(async () => {
    const picked = (items ?? []).filter((item) => chosen.includes(item.attachment.id));
    onFiles(await filesOf(session, picked));
    onClose();
  });
  return (
    <Modal title={t.held} onClose={onClose}>
      {items === null ? <p className="text-label text-muted">{t.heldLoading}</p> : null}
      {items?.length === 0 ? <p className="text-label text-muted">{t.heldEmpty}</p> : null}
      {items && items.length > 0 ? <Grid items={items} chosen={chosen} onToggle={toggle} /> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
        <Button state={state} disabled={chosen.length === 0} onClick={add}>{t.heldAdd(chosen.length)}</Button>
      </div>
    </Modal>
  );
};
