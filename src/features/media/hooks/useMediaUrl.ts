import { useEffect, useState } from 'react';

import type { AttachmentView } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { mediaBytes, mediaThumbnail } from '../api/media';

/** Object URLs of attachments this page already read, by attachment id and size, kept for the page's life. */
const urls = new Map<string, string>();

const thumbnailType = (bytes: Uint8Array): string => {
  if (bytes[0] === 0x89) {
    return 'image/png';
  }
  return bytes[0] === 0x52 ? 'image/webp' : 'image/jpeg';
};

/**
 * The object URL of an attachment's thumbnail, or of its whole bytes once this device holds them; null until then.
 * It is read again when the attachment's state changes, such as a download that completes.
 */
export const useMediaUrl = (attachment: AttachmentView, whole: boolean): string | null => {
  const session = useSession();
  const key = `${attachment.id}:${whole ? 'whole' : 'thumb'}`;
  const [url, setUrl] = useState<string | null>(urls.get(key) ?? null);
  const ready = attachment.state === 'ready' || attachment.state === 'uploading';
  useEffect(() => {
    if (urls.has(key) || (whole && !ready)) {
      setUrl(urls.get(key) ?? null);
      return undefined;
    }
    let current = true;
    const read = whole ? mediaBytes(session, attachment.id) : mediaThumbnail(session, attachment.id);
    void read.then((bytes) => {
      if (!bytes || bytes.length === 0) {
        return;
      }
      const type = whole ? attachment.mime : thumbnailType(bytes);
      const made = URL.createObjectURL(new Blob([bytes as Uint8Array<ArrayBuffer>], { type }));
      urls.set(key, made);
      if (current) {
        setUrl(made);
      }
    });
    return () => {
      current = false;
    };
  }, [session, key, whole, ready, attachment.id, attachment.mime]);
  return url;
};
