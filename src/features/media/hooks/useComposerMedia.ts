import { useState } from 'react';

import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { queueMedia } from '../api/media';
import { mediaStrings as t } from '../constants/mediaStrings';
import { MAX_ITEMS } from '../components/MediaPreview';
import { pickedOf, type PickedItem } from '../utils/prepare';
import { useVoiceRecorder } from './useVoiceRecorder';

interface ComposerMediaOptions {
  roomId: string;
  onQueued: (message: ChatMessage) => void;
}

/**
 * What a room's composer sends besides text: the items picked, dropped or pasted, waiting in the preview, and the
 * voice message being recorded.
 */
export const useComposerMedia = ({ roomId, onQueued }: ComposerMediaOptions) => {
  const session = useSession();
  const [items, setItems] = useState<PickedItem[]>([]);
  const recorder = useVoiceRecorder(roomId);
  const addFiles = (files: File[]) => setItems((held) => {
    if (held.length + files.length > MAX_ITEMS) {
      session.showNotice(t.tooMany);
    }
    return [...held, ...files.slice(0, Math.max(0, MAX_ITEMS - held.length)).map(pickedOf)];
  });
  const clear = () => {
    items.forEach((item) => URL.revokeObjectURL(item.url));
    setItems([]);
  };
  const sendVoice = async (replyTo?: string) => {
    const draft = await recorder.draft();
    if (draft) {
      onQueued(await queueMedia(session, roomId, '', [draft], replyTo));
    }
  };
  return { items, setItems, addFiles, clear, recorder, sendVoice };
};

export type ComposerMedia = ReturnType<typeof useComposerMedia>;
