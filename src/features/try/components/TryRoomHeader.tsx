import { BrandMark } from '@/components/BrandMark';
import { Button } from '@/components/ui/Button';
import type { RoomInfo } from '@/sdk/types';

import { tryStrings as t } from '../constants/strings';

export type TryDialog = 'people' | 'rules' | 'agent';

interface TryRoomHeaderProps {
  room: RoomInfo;
  name: string;
  onOpen: (dialog: TryDialog) => void;
}

/** The room's title, who the visitor is in it, and the buttons that open its dialogs. */
export const TryRoomHeader = ({ room, name, onOpen }: TryRoomHeaderProps) => (
  <header className="flex items-center gap-3 border-b border-line px-4 py-3">
    <BrandMark size={28} />
    <div className="min-w-0 flex-1">
      <h1 className="truncate font-semibold">{room.title ?? t.publicRoom}</h1>
      <p className="truncate text-caption text-muted">{t.members(room.members.length)} · {t.youAre(name)}</p>
    </div>
    <Button variant="outline" size="compact" onClick={() => onOpen('people')}>{t.people}</Button>
    <Button variant="outline" size="compact" onClick={() => onOpen('rules')}>{t.rules}</Button>
    <Button size="compact" className="lg:hidden" onClick={() => onOpen('agent')}>{t.yourAgent}</Button>
  </header>
);
