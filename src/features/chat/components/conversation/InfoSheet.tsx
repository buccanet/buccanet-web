import { useEffect, useState } from 'react';

import { Modal } from '@/components/ui/Modal';
import { formatMoment } from '@/i18n/dates';
import { useToday } from '@/i18n/useToday';
import type { Receipt } from '@/sdk/messageTypes';
import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { receipts as readReceipts } from '../../api/changes';
import { messageStrings } from '../../constants/messageStrings';
import { MessageText } from './MessageText';

interface InfoSheetProps {
  message: ChatMessage;
  onClose: () => void;
}

/** How far each other member got with the message, read again on every Delivery event of its room. */
const useReceipts = (message: ChatMessage): Receipt[] | null => {
  const session = useSession();
  const [receipts, setReceipts] = useState<Receipt[] | null>(null);
  useEffect(() => {
    let current = true;
    const read = () => void readReceipts(session, message.roomId, message.id)
      .then((next) => current && setReceipts(next));
    read();
    const stop = session.listen((event) => {
      if (event.type === 'delivery' && event.roomId === message.roomId) {
        read();
      }
    });
    return () => {
      current = false;
      stop();
    };
  }, [session, message.roomId, message.id]);
  return receipts;
};

/** A member's name, and when it got this far, in the person's own time. */
const ReceiptRow = ({ receipt, at }: { receipt: Receipt; at: number | null }) => {
  const today = useToday();
  return (
    <li className="flex items-baseline gap-2 text-body">
      <span className="min-w-0 flex-1 truncate">{receipt.name}</span>
      {at === null ? null : (
        <time dateTime={new Date(at).toISOString()} className="shrink-0 text-caption text-muted">
          {formatMoment(new Date(at), today)}
        </time>
      )}
    </li>
  );
};

interface SectionProps {
  title: string;
  receipts: Receipt[];
  /** When each member got this far, shown beside its name when known. */
  timeOf?: (receipt: Receipt) => number | null;
}

/** One stage of the message, its members each with the time they reached it. */
const Section = ({ title, receipts, timeOf }: SectionProps) => (
  <section className="space-y-1">
    <h3 className="text-caption font-semibold text-muted">{title}</h3>
    {receipts.length === 0 ? <p className="text-label text-muted">{messageStrings.nobody}</p> : (
      <ul className="space-y-1">
        {receipts.map((receipt) => (
          <ReceiptRow key={receipt.deviceId} receipt={receipt} at={timeOf?.(receipt) ?? null} />
        ))}
      </ul>
    )}
  </section>
);

/** Who read the person's message, who received it, and who has not yet, kept current as ticks move. */
export const InfoSheet = ({ message, onClose }: InfoSheetProps) => {
  const receipts = useReceipts(message) ?? [];
  return (
    <Modal title={messageStrings.infoTitle} onClose={onClose}>
      <blockquote className="line-clamp-4 rounded-bubble bg-bubble-own px-3 py-2 text-body whitespace-pre-wrap">
        <MessageText text={message.text} />
      </blockquote>
      <Section
        title={messageStrings.readBy} receipts={receipts.filter((receipt) => receipt.read)}
        timeOf={(receipt) => receipt.readAtMs}
      />
      <Section
        title={messageStrings.deliveredTo} receipts={receipts.filter((receipt) => receipt.received && !receipt.read)}
        timeOf={(receipt) => receipt.receivedAtMs}
      />
      <Section title={messageStrings.waitingFor} receipts={receipts.filter((receipt) => !receipt.received)} />
    </Modal>
  );
};
