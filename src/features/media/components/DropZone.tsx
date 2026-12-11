import { Upload } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';

import { mediaStrings as t } from '../constants/mediaStrings';

const ZONE = 'pointer-events-none absolute inset-2 z-20 grid place-items-center rounded-sheet border-2 border-dashed '
  + 'border-accent-fg bg-canvas/90';

/** Over the room while files are dragged onto it. */
export const DropZone = () => (
  <div className={ZONE}>
    <p className="flex items-center gap-2 text-title font-semibold text-accent-fg">
      <Icon icon={Upload} />
      {t.dropHere}
    </p>
  </div>
);
