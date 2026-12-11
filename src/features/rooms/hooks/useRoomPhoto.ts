import { useEffect, useState } from 'react';

import type { RoomInfo } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { roomPhoto } from '../api/roomDetails';

/** Object URLs of room photos this page read, by photo id, kept for the page's life. */
const urls = new Map<string, string>();

/** The object URL of a room's photo, read again when its admins change it; null without one. */
export const useRoomPhoto = (room: RoomInfo): string | null => {
  const session = useSession();
  const id = room.photo ?? null;
  const [url, setUrl] = useState<string | null>(id ? urls.get(id) ?? null : null);
  useEffect(() => {
    if (!id || urls.has(id)) {
      setUrl(id ? urls.get(id) ?? null : null);
      return undefined;
    }
    let current = true;
    void roomPhoto(session, room.roomId).then((bytes) => {
      if (bytes && bytes.length > 0) {
        const made = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }));
        urls.set(id, made);
        if (current) {
          setUrl(made);
        }
      }
    });
    return () => {
      current = false;
    };
  }, [session, room.roomId, id]);
  return url;
};
