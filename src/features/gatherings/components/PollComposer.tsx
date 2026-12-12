import { useState } from 'react';
import { Plus, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Modal } from '@/components/ui/Modal';
import { TextField } from '@/components/ui/TextField';
import { DateTimeField } from '@/components/ui/DateTimeField';
import { Toggle } from '@/components/ui/Toggle';
import { common } from '@/i18n/common';

import { gatheringStrings as t } from '../constants/gatheringStrings';

/** The fewest and most options a poll offers. */
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 12;

/** The poll the person asks, as the composer hands it over. */
export interface NewPoll {
  question: string;
  options: string[];
  multiple: boolean;
  /** When answers stop, in ms since the epoch; null keeps the poll open until its author closes it. */
  closesAtMs: number | null;
}

interface PollComposerProps {
  onAsk: (poll: NewPoll) => Promise<unknown>;
  onClose: () => void;
}

const FIELD = 'h-11 min-w-0 flex-1 rounded-control border border-line bg-surface px-4 text-body outline-none '
  + 'placeholder:text-muted focus:border-accent-fg';

/** The words of a failure, whatever was thrown. */
const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

interface OptionListProps {
  options: string[];
  onChange: (options: string[]) => void;
}

/** The options edited in place, each removable while more than the fewest remain, and the button that adds one. */
const OptionList = ({ options, onChange }: OptionListProps) => (
  <>
    <ul className="space-y-2">
      {options.map((option, index) => (
        // Options are edited in place, so their position names them.
        <li key={index} className="flex items-center gap-1">
          <input
            aria-label={t.option(index + 1)} placeholder={t.option(index + 1)} value={option} className={FIELD}
            onChange={(event) => onChange(options.map((held, at) => (at === index ? event.target.value : held)))}
          />
          {options.length > MIN_OPTIONS ? (
            <IconButton
              icon={X} label={t.removeOption(index + 1)}
              onClick={() => onChange(options.filter((_, at) => at !== index))}
            />
          ) : null}
        </li>
      ))}
    </ul>
    {options.length < MAX_OPTIONS ? (
      <Button variant="ghost" size="small" onClick={() => onChange([...options, ''])}>
        <Icon icon={Plus} size="1rem" />{t.addOption}
      </Button>
    ) : null}
  </>
);

const DAY_MS = 86_400_000;
const LABELS = { date: t.date, time: t.time, previous: t.previousMonth, next: t.nextMonth };

/** A deadline for answers, off by default, a day ahead when turned on, picked with the app's own pickers. */
const Deadline = ({ closesAt, onChange }: { closesAt: Date | null; onChange: (closesAt: Date | null) => void }) => (
  <div className="space-y-3">
    <Toggle
      label={t.deadline} hint={t.deadlineHint} checked={closesAt !== null}
      onChange={(on) => onChange(on ? new Date(Math.ceil((Date.now() + DAY_MS) / 3_600_000) * 3_600_000) : null)}
    />
    {closesAt ? (
      <DateTimeField label={t.closesAt} value={closesAt} onChange={onChange} labels={LABELS} min={new Date()} />
    ) : null}
  </div>
);

/**
 * Asks a poll: a question and 2 to 12 options added and removed in place, one answer or several, and a deadline
 * when the person sets one.
 */
export const PollComposer = ({ onAsk, onClose }: PollComposerProps) => {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [multiple, setMultiple] = useState(false);
  const [closesAt, setClosesAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const filled = options.map((option) => option.trim()).filter(Boolean);
  const closesAtMs = closesAt ? closesAt.getTime() : null;
  const ask = () => void onAsk({ question: question.trim(), options: filled, multiple, closesAtMs })
    .then(onClose, (cause: unknown) => setError(messageOf(cause)));
  return (
    <Modal title={t.newPoll} onClose={onClose}>
      <TextField
        id="poll-question" label={t.question} value={question} autoFocus
        onChange={(event) => setQuestion(event.target.value)}
      />
      <OptionList options={options} onChange={setOptions} />
      <Toggle label={t.multiple} hint={t.multipleHint} checked={multiple} onChange={setMultiple} />
      <Deadline closesAt={closesAt} onChange={setClosesAt} />
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
        <Button disabled={!question.trim() || filled.length < MIN_OPTIONS} onClick={ask}>{t.ask}</Button>
      </div>
    </Modal>
  );
};
