import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { DateTimeField } from '@/components/ui/DateTimeField';
import { Modal } from '@/components/ui/Modal';
import { TextArea } from '@/components/ui/TextArea';
import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';
import { common } from '@/i18n/common';
import type { EventInfo } from '@/sdk/roomTypes';

import { gatheringStrings as t } from '../constants/gatheringStrings';

interface EventComposerProps {
  /** The event as it stands, when its author changes it. */
  initial?: EventInfo;
  onSave: (event: EventInfo) => Promise<unknown>;
  onClose: () => void;
}

const HOUR_MS = 3_600_000;
const LABELS = { date: t.date, time: t.time, previous: t.previousMonth, next: t.nextMonth };

/** The next whole hour from now. */
const nextHour = (): Date => new Date(Math.ceil(Date.now() / HOUR_MS) * HOUR_MS);

/** The words of a failure, whatever was thrown. */
const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** What the form holds while the person writes the event. */
interface EventForm {
  title: string;
  starts: Date;
  ends: Date | null;
  location: string;
  description: string;
}

/** The form filled from the event as it stands, or empty with a start at the next whole hour. */
const formOf = (initial?: EventInfo): EventForm => ({
  title: initial?.title ?? '',
  starts: initial ? new Date(initial.startsAt) : nextHour(),
  ends: initial?.endsAt ? new Date(initial.endsAt) : null,
  location: initial?.location ?? '',
  description: initial?.description ?? '',
});

/** What the form holds, turned into the event the SDK takes. */
const infoOf = (form: EventForm): EventInfo => ({
  title: form.title.trim(),
  startsAt: form.starts.toISOString(),
  endsAt: form.ends?.toISOString(),
  location: form.location.trim() || undefined,
  description: form.description.trim() || undefined,
});

interface EventFieldsProps {
  form: EventForm;
  onChange: (patch: Partial<EventForm>) => void;
}

/** The event's title, its start, an end the person may add, its place and its description. */
const EventFields = ({ form, onChange }: EventFieldsProps) => (
  <>
    <TextField
      id="event-title" label={t.title} value={form.title} autoFocus
      onChange={(event) => onChange({ title: event.target.value })}
    />
    <DateTimeField
      label={t.starts} value={form.starts} labels={LABELS} min={new Date()}
      onChange={(starts) => onChange({ starts })}
    />
    <Toggle
      label={t.withEnd} checked={form.ends !== null}
      onChange={(on) => onChange({ ends: on ? new Date(form.starts.getTime() + HOUR_MS) : null })}
    />
    {form.ends ? (
      <DateTimeField
        label={t.ends} value={form.ends} labels={LABELS} min={form.starts}
        onChange={(ends) => onChange({ ends })}
      />
    ) : null}
    <TextField
      id="event-location" label={t.location} value={form.location}
      onChange={(event) => onChange({ location: event.target.value })}
    />
    <TextArea
      id="event-description" label={t.description} value={form.description}
      onChange={(event) => onChange({ description: event.target.value })}
    />
  </>
);

/** Proposes an event, or changes one: its title, start and end with the app's own pickers, place and description. */
export const EventComposer = ({ initial, onSave, onClose }: EventComposerProps) => {
  const [form, setForm] = useState(() => formOf(initial));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const change = (patch: Partial<EventForm>) => setForm((held) => ({ ...held, ...patch }));
  const save = () => {
    if (form.ends && form.ends < form.starts) {
      setError(t.endsBeforeStart);
      return;
    }
    setBusy(true);
    void onSave(infoOf(form))
      .then(onClose, (cause: unknown) => setError(messageOf(cause))).finally(() => setBusy(false));
  };
  return (
    <Modal title={initial ? t.editEvent : t.newEvent} onClose={onClose}>
      <EventFields form={form} onChange={change} />
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
        <Button disabled={busy || !form.title.trim()} onClick={save}>{initial ? t.save : t.propose}</Button>
      </div>
    </Modal>
  );
};
