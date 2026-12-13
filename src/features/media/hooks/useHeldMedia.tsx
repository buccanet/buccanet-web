import { useState } from 'react';
import { Images } from 'lucide-react';

import { HeldMediaDialog } from '../components/HeldMediaDialog';
import type { AttachExtra } from '../components/AttachMenu';
import { mediaStrings as t } from '../constants/mediaStrings';

/** The paperclip's entry for the photos this device holds, and the grid it opens. */
export const useHeldMedia = (onFiles: (files: File[]) => void) => {
  const [open, setOpen] = useState(false);
  const extra: AttachExtra = { label: t.held, icon: Images, run: () => setOpen(true) };
  return { extra, dialog: open ? <HeldMediaDialog onFiles={onFiles} onClose={() => setOpen(false)} /> : null };
};
