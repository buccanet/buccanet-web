import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';

import { Modal } from '@/components/ui/Modal';
import { formatListTime } from '@/i18n/dates';
import { useToday } from '@/i18n/useToday';
import { common } from '@/i18n/common';
import type { ChatMessage } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { starredMessages } from '../api/changes';
import { messageStrings } from '../constants/messageStrings';
import { messageGist } from '../utils/messageGist';
import { roomName } from '../utils/roomName';

const ROW = 'flex w-full flex-col gap-1 rounded-small px-2 py-2 text-start transition hover:bg-raised active:bg-line';

/** Every message the person starred, newest first; a tap opens its room at that message. */
export const StarredDialog = ({ onClose }: { onClose: () => void }) => {
  const session = useSession();
  const { rooms, me } = useBuccanet();
  const today = useToday();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  useEffect(() => {
    void starredMessages(session).then(setMessages);
  }, [session]);
  const open = (message: ChatMessage) => {
    onClose();
    void navigate(`/chat/${message.roomId}/m/${message.id}`);
  };
  const nameOf = (roomId: string) => {
    const room = rooms.find((candidate) => candidate.roomId === roomId);
    return room ? roomName(room) : '';
  };
  return (
    <Modal title={messageStrings.starredTitle} onClose={onClose}>
      {messages?.length === 0 ? <p className="text-label text-muted">{messageStrings.starredEmpty}</p> : null}
      <ul className="scroll-thin max-h-[60dvh] space-y-1 overflow-y-auto">
        {(messages ?? []).map((message) => (
          <li key={message.id}>
            <button type="button" className={ROW} onClick={() => open(message)}>
              <span className="flex items-baseline gap-2 text-caption text-muted">
                <span className="min-w-0 flex-1 truncate">
                  {message.own ? common.you : message.authorName} · {nameOf(message.roomId)}
                </span>
                <time dateTime={message.at}>{formatListTime(new Date(message.at), today)}</time>
              </span>
              <span className="line-clamp-2 text-body">{messageGist(message, me?.deviceId ?? '')}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
};
