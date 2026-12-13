import { useEffect, useState } from 'react';

import { abandoned, inBackground } from '@/sdk/scheduling';
import type { AttachmentView } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { mediaBytes, mediaThumbnail } from '../api/media';
import { cachedUrl, keepUrl } from '../utils/urlCache';

const thumbnailType = (bytes: Uint8Array): string => {
  if (bytes[0] === 0x89) {
    return 'image/png';
  }
  return bytes[0] === 0x52 ? 'image/webp' : 'image/jpeg';
};

/**
 * The object URL of an attachment's thumbnail, or of its whole bytes once this device holds them; null until then.
 * It is read again when the attachment's state changes, such as a download that completes. The read waits its turn
 * behind input, and a bubble that scrolls away before its read starts never makes it.
 */
export const useMediaUrl = (attachment: AttachmentView, whole: boolean): string | null => {
  const session = useSession();
  const key = `${attachment.id}:${whole ? 'whole' : 'thumb'}`;
  const [url, setUrl] = useState<string | null>(cachedUrl(key) ?? null);
  const ready = attachment.state === 'ready' || attachment.state === 'uploading';
  useEffect(() => {
    const kept = cachedUrl(key);
    if (kept || (whole && !ready)) {
      setUrl(kept ?? null);
      return undefined;
    }
    const left = new AbortController();
    const read = () => (whole ? mediaBytes(session, attachment.id) : mediaThumbnail(session, attachment.id));
    inBackground(read, left.signal).then((bytes) => {
      if (bytes && bytes.length > 0) {
        const type = whole ? attachment.mime : thumbnailType(bytes);
        setUrl(keepUrl(key, new Blob([bytes as Uint8Array<ArrayBuffer>], { type })));
      }
    }, (cause: unknown) => {
      if (!abandoned(cause)) {
        throw cause;
      }
    });
    return () => left.abort();
  }, [session, key, whole, ready, attachment.id, attachment.mime]);
  return url;
};
