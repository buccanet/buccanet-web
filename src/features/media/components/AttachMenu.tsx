import { useRef, useState } from 'react';
import { Camera, FileText, Image, Paperclip, type LucideIcon } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Popover } from '@/components/ui/Popover';

import { mediaStrings as t } from '../constants/mediaStrings';
import { pickFiles } from '../utils/filePicker';

const ITEM = 'flex min-h-10 pointer-coarse:min-h-11 w-full items-center gap-3 rounded-small px-3 text-start text-label '
  + 'text-fg hover:bg-raised '
  + 'focus:bg-raised focus:outline-none active:bg-line';

const SOURCES = [
  { label: t.gallery, icon: Image, options: { accept: 'image/*,video/*', multiple: true } },
  {
    label: t.camera,
    icon: Camera,
    options: { accept: 'image/*,video/*', multiple: false, capture: 'environment' as const },
  },
  { label: t.document, icon: FileText, options: { accept: '*/*', multiple: true } },
];

type Source = (typeof SOURCES)[number];

/** Something else the composer starts from the paperclip, such as a poll. */
export interface AttachExtra {
  label: string;
  icon: LucideIcon;
  run: () => void;
}

interface AttachMenuProps {
  onFiles: (files: File[]) => void;
  extras?: AttachExtra[];
}

interface MenuItemProps {
  icon: LucideIcon;
  label: string;
  onSelect: () => void;
}

/** One entry of the paperclip's menu. */
const MenuItem = ({ icon, label, onSelect }: MenuItemProps) => (
  <button type="button" role="menuitem" className={ITEM} onClick={onSelect}>
    <Icon icon={icon} className="text-muted" />
    {label}
  </button>
);

/** The paperclip: photos and videos, the camera on a phone, any document, and what else the room offers. */
export const AttachMenu = ({ onFiles, extras = [] }: AttachMenuProps) => {
  const trigger = useRef<HTMLButtonElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const pickFrom = (source: Source) => {
    setAnchor(null);
    void pickFiles(source.options).then((files) => files.length > 0 && onFiles(files));
  };
  const runExtra = (extra: AttachExtra) => {
    setAnchor(null);
    extra.run();
  };
  return (
    <>
      <IconButton
        ref={trigger} icon={Paperclip} label={t.attach} aria-haspopup="menu" active={anchor !== null}
        onClick={() => setAnchor(trigger.current?.getBoundingClientRect() ?? null)}
      />
      {anchor ? (
        <Popover anchor={anchor} label={t.attach} role="menu" onClose={() => setAnchor(null)}>
          <div className="w-56">
            {SOURCES.map((source) => (
              <MenuItem key={source.label} icon={source.icon} label={source.label} onSelect={() => pickFrom(source)} />
            ))}
            {extras.map((extra) => (
              <MenuItem key={extra.label} icon={extra.icon} label={extra.label} onSelect={() => runExtra(extra)} />
            ))}
          </div>
        </Popover>
      ) : null}
    </>
  );
};
