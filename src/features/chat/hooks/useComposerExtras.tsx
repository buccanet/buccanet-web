import { useContactShare } from '@/features/contacts/hooks/useContactShare';
import { useGatheringComposers } from '@/features/gatherings/hooks/useGatheringComposers';
import { useHeldMedia } from '@/features/media/hooks/useHeldMedia';
import type { ChatMessage } from '@/sdk/types';

/**
 * What the paperclip offers besides the file chooser: the photos this device holds, polls, events and contact
 * cards, with the dialog one of them opened.
 */
export const useComposerExtras = (
  roomId: string, onQueued: (message: ChatMessage) => void, onFiles: (files: File[]) => void,
) => {
  const held = useHeldMedia(onFiles);
  const gatherings = useGatheringComposers(roomId, onQueued);
  const contactShare = useContactShare(roomId, onQueued);
  return {
    extras: [held.extra, ...gatherings.extras, contactShare.extra],
    dialogs: (
      <>
        {held.dialog}
        {gatherings.dialog}
        {contactShare.dialog}
      </>
    ),
  };
};
