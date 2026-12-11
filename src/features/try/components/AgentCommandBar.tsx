import { useState, type FormEvent, type KeyboardEvent } from 'react';

import { Button } from '@/components/ui/Button';

import { tryStrings as t } from '../constants/strings';
import type { AgentRunner } from '../services/agentRunner';
import { TensorPassCredit } from './TensorPassCredit';

const FIELD_CLASS = [
  'scroll-thin max-h-40 min-h-11 flex-1 resize-none rounded-control border border-line bg-surface',
  'px-4 py-3 text-body outline-none focus:border-accent-fg',
].join(' ');

interface AgentCommandBarProps {
  name: string;
  runner: AgentRunner | null;
}

/**
 * The visitor's one input in the Try it room: what they tell their agent to say or do. The agent
 * writes in the room, so every message under its name is the agent's. Enter sends, Shift Enter
 * adds a line. The TensorPass credit sits under the field.
 */
export const AgentCommandBar = ({ name, runner }: AgentCommandBarProps) => {
  const [request, setRequest] = useState('');

  const send = (event?: FormEvent) => {
    event?.preventDefault();
    const value = request.trim();
    if (!runner || !value) {
      return;
    }
    runner.ask(value);
    setRequest('');
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send();
    }
  };

  return (
    <form onSubmit={send} className="border-t border-line p-3">
      <div className="flex items-end gap-2">
        <textarea
          aria-label={t.commandLabel(name)} rows={1} value={request} maxLength={2000}
          placeholder={t.commandPlaceholder(name)}
          className={FIELD_CLASS}
          onChange={(event) => setRequest(event.target.value)} onKeyDown={onKeyDown}
        />
        <Button type="submit" disabled={!runner || !request.trim()}>{t.tell}</Button>
      </div>
      <p className="mt-2 flex justify-center text-caption text-muted">
        <TensorPassCredit />
      </p>
    </form>
  );
};
