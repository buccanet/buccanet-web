import { useEffect, useState } from 'react';

import { Modal } from '@/components/ui/Modal';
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

const Section = ({ title, receipts }: { title: string; receipts: Receipt[] }) => (
  <section className="space-y-1">
    <h3 className="text-caption font-semibold text-muted">{title}</h3>
    {receipts.length === 0 ? <p className="text-label text-muted">{messageStrings.nobody}</p> : (
      <ul className="space-y-1">
        {receipts.map((receipt) => <li key={receipt.deviceId} className="truncate text-body">{receipt.name}</li>)}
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
      <Section title={messageStrings.readBy} receipts={receipts.filter((receipt) => receipt.read)} />
      <Section
        title={messageStrings.deliveredTo} receipts={receipts.filter((receipt) => receipt.received && !receipt.read)}
      />
      <Section title={messageStrings.waitingFor} receipts={receipts.filter((receipt) => !receipt.received)} />
    </Modal>
  );
};
