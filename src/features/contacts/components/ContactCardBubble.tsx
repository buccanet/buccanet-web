import { useState } from 'react';
import { useNavigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { PhotoAvatar } from '@/features/profile/components/PhotoAvatar';
import type { ChatMessage, SharedContact } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { addSharedContact, openDirect } from '../actions';
import { contactsStrings as s } from '../constants/strings';

interface ContactCardBubbleProps {
  message: ChatMessage;
  contact: SharedContact;
}

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

interface CardActionsProps {
  message: ChatMessage;
  contact: SharedContact;
  known: boolean;
  onError: (error: string) => void;
}

/** Add while the person is not a contact yet, and Message, which opens the direct chat. */
const CardActions = ({ message, contact, known, onError }: CardActionsProps) => {
  const session = useSession();
  const navigate = useNavigate();
  const attempt = (action: Promise<unknown>) => void action.catch((cause: unknown) => onError(messageOf(cause)));
  const write = () => openDirect(session, contact.personId).then((direct) => navigate(`/chat/${direct.roomId}`));
  return (
    <div className="flex gap-2">
      {known ? null : (
        <Button size="small" onClick={() => attempt(addSharedContact(session, message.roomId, message.id))}>
          {s.addShared}
        </Button>
      )}
      <Button size="small" variant="outline" onClick={() => attempt(write())}>{s.messageShared}</Button>
    </div>
  );
};

/**
 * A person shared as a contact card: its name, Add while it is not a contact of the person, and Message, which
 * opens the direct chat. The person's own card offers neither.
 */
export const ContactCardBubble = ({ message, contact }: ContactCardBubbleProps) => {
  const { contacts, rooms } = useBuccanet();
  const [error, setError] = useState<string | null>(null);
  const known = contacts.some((held) => held.personId === contact.personId);
  const room = rooms.find((held) => held.roomId === message.roomId);
  const own = Boolean(room?.members.some((member) => member.own && member.personId === contact.personId));
  return (
    <div role="group" aria-label={s.sharedCard(contact.name)} className="w-64 max-w-full space-y-2">
      <div className="flex items-center gap-3">
        <PhotoAvatar name={contact.name} kind={contact.kind} size={44} />
        <span className="min-w-0 flex-1">
          <span className={`block truncate text-body font-semibold ${contact.kind === 'agent' ? 'font-mono' : ''}`}>
            {contact.name}
          </span>
          {known ? <span className="block text-caption text-muted">{s.alreadyYours}</span> : null}
        </span>
      </div>
      {own ? null : <CardActions message={message} contact={contact} known={known} onError={setError} />}
      {error ? <p role="alert" className="text-caption text-danger">{error}</p> : null}
    </div>
  );
};
