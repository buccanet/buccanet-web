import { useState } from 'react';
import { Plus, X } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { IconButton } from '@/components/ui/IconButton';
import { Modal } from '@/components/ui/Modal';
import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';
import { common } from '@/i18n/common';

import { gatheringStrings as t } from '../constants/gatheringStrings';

/** The fewest and most options a poll offers. */
const MIN_OPTIONS = 2;
const MAX_OPTIONS = 12;

/** The poll the person asks, as the composer hands it over. */
interface NewPoll {
  question: string;
  options: string[];
  multiple: boolean;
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

/** Asks a poll: a question and 2 to 12 options added and removed in place, one answer or several. */
export const PollComposer = ({ onAsk, onClose }: PollComposerProps) => {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [multiple, setMultiple] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const filled = options.map((option) => option.trim()).filter(Boolean);
  const ask = () => void onAsk({ question: question.trim(), options: filled, multiple })
    .then(onClose, (cause: unknown) => setError(messageOf(cause)));
  return (
    <Modal title={t.newPoll} onClose={onClose}>
      <TextField
        id="poll-question" label={t.question} value={question} autoFocus
        onChange={(event) => setQuestion(event.target.value)}
      />
      <OptionList options={options} onChange={setOptions} />
      <Toggle label={t.multiple} hint={t.multipleHint} checked={multiple} onChange={setMultiple} />
      {error ? <p role="alert" className="text-label text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
        <Button disabled={!question.trim() || filled.length < MIN_OPTIONS} onClick={ask}>{t.ask}</Button>
      </div>
    </Modal>
  );
};
