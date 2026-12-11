import { useEffect, useState } from 'react';
import { CalendarDays, MapPin } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Icon } from '@/components/ui/Icon';
import type { EventInfo, EventView, RsvpAnswer } from '@/sdk/roomTypes';
import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { rsvp, updateEvent } from '../api/gatherings';
import { gatheringStrings as t } from '../constants/gatheringStrings';
import { scheduleReminder } from '../utils/eventReminders';
import { eventWhen } from '../utils/eventTime';
import { EventComposer } from './EventComposer';

interface EventBubbleProps {
  message: ChatMessage;
  event: EventView;
  onChanged: (message: ChatMessage) => void;
}

interface AnswerChoice {
  answer: Exclude<RsvpAnswer, 'none'>;
  label: string;
  names: keyof EventView;
}

const ANSWERS: AnswerChoice[] = [
  { answer: 'going', label: t.going, names: 'going' },
  { answer: 'maybe', label: t.maybe, names: 'maybe' },
  { answer: 'declined', label: t.declined, names: 'declined' },
];

const DETAIL = 'flex gap-2 text-label';
const DETAIL_ICON = 'mt-0.5 text-muted';

/** The classes of one answer, marked when it is the person's. */
const answerClass = (on: boolean): string => [
  'flex flex-1 flex-col items-center rounded-small border px-2 py-1 text-caption transition disabled:opacity-50',
  on ? 'border-accent-fg bg-accent/15 text-fg' : 'border-line text-muted enabled:hover:text-fg',
].join(' ');

/** Going, Maybe and Declined with their counts; the person's answer is marked, and a tap on it takes it back. */
const Answers = ({ message, event, onChanged }: EventBubbleProps) => {
  const session = useSession();
  const answer = (choice: RsvpAnswer) =>
    void rsvp(session, message.roomId, message.id, event.mine === choice ? 'none' : choice).then(onChanged);
  return (
    <div className="flex gap-1">
      {ANSWERS.map((choice) => {
        const names = event[choice.names] as string[];
        return (
          <button
            key={choice.answer}
            type="button"
            aria-pressed={event.mine === choice.answer}
            title={names.join(', ')}
            disabled={event.info.cancelled}
            className={answerClass(event.mine === choice.answer)}
            onClick={() => answer(choice.answer)}
          >
            <span className="font-semibold">{choice.label}</span>
            <span key={names.length} className="count-in tabular-nums">{t.answer(names.length)}</span>
          </button>
        );
      })}
    </div>
  );
};

interface EventDetailsProps {
  info: EventInfo;
}

/** The event's title, its cancelled state, when and where it happens, and what it is about. */
const EventDetails = ({ info }: EventDetailsProps) => (
  <>
    <p className={`text-body font-semibold ${info.cancelled ? 'line-through' : ''}`}>{info.title}</p>
    {info.cancelled ? <p className="text-caption font-semibold text-danger">{t.cancelled}</p> : null}
    <p className={DETAIL}><Icon icon={CalendarDays} size="1rem" className={DETAIL_ICON} />{eventWhen(info)}</p>
    {info.location ? (
      <p className={DETAIL}><Icon icon={MapPin} size="1rem" className={DETAIL_ICON} />{info.location}</p>
    ) : null}
    {info.description ? <p className="whitespace-pre-wrap text-label text-muted">{info.description}</p> : null}
  </>
);

/** The author's buttons that change the event or cancel it, each through its own dialog. */
const AuthorActions = ({ message, event, onChanged }: EventBubbleProps) => {
  const session = useSession();
  const [open, setOpen] = useState<'edit' | 'cancel' | null>(null);
  const { info } = event;
  const save = (next: EventInfo) => updateEvent(session, message.roomId, message.id, next).then(onChanged);
  return (
    <>
      {message.own && !info.cancelled ? (
        <div className="flex gap-2">
          <Button size="tiny" variant="outline" onClick={() => setOpen('edit')}>{t.edit}</Button>
          <Button size="tiny" variant="ghost" onClick={() => setOpen('cancel')}>{t.cancelEvent}</Button>
        </div>
      ) : null}
      {open === 'edit' ? <EventComposer initial={info} onClose={() => setOpen(null)} onSave={save} /> : null}
      {open === 'cancel' ? (
        <ConfirmDialog
          title={t.cancelTitle} confirmLabel={t.cancelEvent} variant="danger" onClose={() => setOpen(null)}
          onConfirm={() => save({ ...info, cancelled: true })}
        >
          <p>{t.cancelBody}</p>
        </ConfirmDialog>
      ) : null}
    </>
  );
};

/**
 * An event: its title, when it happens in the person's time zone, where, and what it is about, with the answers.
 * Its author can change it or cancel it; a reminder comes 15 minutes before it for those who go.
 */
export const EventBubble = ({ message, event, onChanged }: EventBubbleProps) => {
  useEffect(() => scheduleReminder(message), [message]);
  return (
    <div className="w-72 max-w-full space-y-2">
      <EventDetails info={event.info} />
      <Answers message={message} event={event} onChanged={onChanged} />
      <AuthorActions message={message} event={event} onChanged={onChanged} />
    </div>
  );
};
