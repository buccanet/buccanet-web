import { useEffect, useState } from 'react';

import type { LinkPreview } from '@/sdk/roomTypes';

/** The bytes of an unpadded URL safe base64 text. */
const decode = (text: string): Uint8Array<ArrayBuffer> => {
  const plain = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(plain, (char) => char.charCodeAt(0));
};

/** An object URL of the preview's thumbnail while the card shows. */
const useThumbnail = (thumbnail: string | undefined): string | null => {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!thumbnail) {
      return undefined;
    }
    const made = URL.createObjectURL(new Blob([decode(thumbnail)]));
    setUrl(made);
    return () => URL.revokeObjectURL(made);
  }, [thumbnail]);
  return url;
};

const hostOf = (url: string): string => {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
};

const CARD = 'mb-1 flex overflow-hidden rounded-small border-s-4 border-accent-fg bg-canvas/60 text-start '
  + 'hover:bg-canvas/80';

/**
 * A preview of the message's first link, as the sender's device made it: the page's picture, title, words and
 * site. This device does not reach the site to show it.
 */
export const LinkPreviewCard = ({ preview }: { preview: LinkPreview }) => {
  const thumbnail = useThumbnail(preview.thumbnail);
  return (
    <a href={preview.url} target="_blank" rel="noopener noreferrer" className={CARD}>
      {thumbnail ? <img src={thumbnail} alt="" className="size-16 shrink-0 object-cover" /> : null}
      <span className="min-w-0 flex-1 px-2 py-1">
        {preview.title ? <span className="block truncate text-label font-semibold">{preview.title}</span> : null}
        {preview.description ? (
          <span className="line-clamp-2 text-caption text-muted">{preview.description}</span>
        ) : null}
        <span className="block truncate text-caption text-accent-fg">{hostOf(preview.url)}</span>
      </span>
    </a>
  );
};
