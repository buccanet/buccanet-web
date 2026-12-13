import { Popover } from '@/components/ui/Popover';

import { messageStrings } from '../../constants/messageStrings';
import { EmojiGrid } from './EmojiGrid';

interface EmojiPickerProps {
  anchor: DOMRect;
  /** The emoji the person reacted with, ringed so a tap takes it back. */
  mine: string | undefined;
  onPick: (emoji: string, from: DOMRect) => void;
  onClose: () => void;
}

/** Every emoji beside a message, to react with, the recently and often used first. */
export const EmojiPicker = ({ anchor, mine, onPick, onClose }: EmojiPickerProps) => (
  <Popover anchor={anchor} label={messageStrings.emojiTitle} onClose={onClose}>
    <div className="h-80 w-80 max-w-full p-1">
      <EmojiGrid mine={mine} onPick={onPick} />
    </div>
  </Popover>
);
