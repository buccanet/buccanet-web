import { createContext, useContext } from 'react';

import type { ChatMessage, MemberInfo } from '@/sdk/types';

/**
 * What the rows of a conversation can do with a message, from the room that shows it. A conversation without them,
 * such as the Try it room's, shows its messages and offers no action.
 */
export interface Interactions {
  members: MemberInfo[];
  /** Opens the actions of a message beside where it stands on screen. */
  openMenu: (message: ChatMessage, anchor: DOMRect) => void;
  /** The message whose actions are open, which stays bright while the rest dims. */
  menuFor: string | null;
  /** The person is picking several messages: a press toggles one in place of opening it. */
  selecting: boolean;
  selected: ReadonlyMap<string, ChatMessage>;
  toggleSelected: (message: ChatMessage) => void;
  /** Reacts with an emoji, or takes the person's reaction back when it is that emoji. */
  react: (message: ChatMessage, emoji: string) => void;
  reply: (message: ChatMessage) => void;
  /** Shows a message the person names, such as the one a reply quotes. */
  jumpTo: (messageId: string) => void;
  /** The message just jumped to, which glows briefly. */
  highlight: string | null;
  openReactions: (message: ChatMessage) => void;
  openMember: (deviceId: string) => void;
  /** Shows a message as a change of the person left it, before the device's event confirms it. */
  showChanged: (message: ChatMessage) => void;
  /** Opens a photo or video of a message full screen. */
  openMedia: (message: ChatMessage, attachmentId: string) => void;
}

export const InteractionsContext = createContext<Interactions | null>(null);

export const useInteractions = (): Interactions | null => useContext(InteractionsContext);

/** The reactions offered first, the first of them on a double tap. */
export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'] as const;
