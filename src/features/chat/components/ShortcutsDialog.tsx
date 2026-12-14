import { Modal } from '@/components/ui/Modal';
import { shortcutLabel } from '@/components/ui/shortcuts';

import { SHORTCUTS } from '../constants/shortcuts';
import { shortcutStrings as t } from '../constants/shortcutStrings';

const ROWS: { label: string; keys: string }[] = [
  { label: t.search, keys: shortcutLabel(SHORTCUTS.search) },
  { label: t.roomSearch, keys: shortcutLabel(SHORTCUTS.roomSearch) },
  { label: t.previousRoom, keys: shortcutLabel(SHORTCUTS.previousRoom) },
  { label: t.nextRoom, keys: shortcutLabel(SHORTCUTS.nextRoom) },
  { label: t.help, keys: shortcutLabel(SHORTCUTS.help) },
  { label: t.close, keys: t.escape },
];

const KEYS = 'shrink-0 rounded-small border border-line bg-raised px-2 py-0.5 font-mono text-caption text-fg';

/** The app's keyboard shortcuts, each with its keys as this system names them. */
export const ShortcutsDialog = ({ onClose }: { onClose: () => void }) => (
  <Modal title={t.title} onClose={onClose}>
    <dl className="space-y-2">
      {ROWS.map((row) => (
        <div key={row.label} className="flex items-center justify-between gap-4">
          <dt className="text-label">{row.label}</dt>
          <dd><kbd className={KEYS}>{row.keys}</kbd></dd>
        </div>
      ))}
    </dl>
    <p className="text-caption leading-relaxed text-muted">{t.note}</p>
  </Modal>
);
