import { Pencil, X } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { common } from '@/i18n/common';

import { messageStrings } from '../constants/messageStrings';
import type { ComposerMode } from '../hooks/useComposerMode';
import { QuoteCard } from './conversation/QuoteCard';

interface ComposerBannerProps {
  mode: ComposerMode;
  onCancel: () => void;
}

const quoteOf = (mode: Extract<ComposerMode, { kind: 'reply' }>) => ({
  id: mode.message.id,
  authorName: mode.message.own ? common.you : mode.message.authorName,
  excerpt: mode.message.text.replace(/\s+/g, ' ').trim(),
  available: true,
  deleted: false,
});

/** Over the field: the message a reply quotes, or the banner of an edit, each with the way out of it. */
export const ComposerBanner = ({ mode, onCancel }: ComposerBannerProps) => {
  if (mode.kind === 'reply') {
    return (
      <div className="pb-2" aria-label={messageStrings.replyingTo(mode.message.authorName)}>
        <QuoteCard
          quote={quoteOf(mode)}
          trailing={<IconButton icon={X} label={messageStrings.cancelReply} className="-my-2" onClick={onCancel} />}
        />
      </div>
    );
  }
  return (
    <div className="pb-2">
      <div className="flex items-center gap-2 rounded-small border-s-4 border-accent-fg bg-raised py-1 ps-3 pe-1">
        <Icon icon={Pencil} className="text-accent-fg" />
        <span className="min-w-0 flex-1">
          <span className="block text-caption font-semibold text-accent-fg">{messageStrings.editing}</span>
          <span className="block truncate text-label text-muted">{mode.message.text}</span>
        </span>
        <IconButton icon={X} label={messageStrings.cancelEdit} onClick={onCancel} />
      </div>
      {mode.refused ? <p role="alert" className="px-1 pt-2 text-label text-danger">{mode.refused}</p> : null}
    </div>
  );
};
