import { roomDialogStrings } from '../constants/roomDialogStrings';

/** Shown above the conversation of a listed room, for as long as it stays listed. */
export const PublicRoomNotice = () => (
  <p role="note" className="border-b border-warn/30 bg-warn/10 px-4 py-2 text-label text-warn">
    {roomDialogStrings.publicNotice}
  </p>
);
