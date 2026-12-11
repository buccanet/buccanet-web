import { useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { roomDialogStrings } from '@/features/chat/constants/roomDialogStrings';
import { common } from '@/i18n/common';

import { groupStrings as t } from '../constants/groupStrings';
import { useGroupDraft } from '../hooks/useGroupDraft';
import { DetailsStep } from './DetailsStep';
import { PeopleStep } from './PeopleStep';
import { SettingsStep } from './SettingsStep';

const STEPS = [t.people, t.details, t.settings];

/** Where the person stands among the steps. */
const StepMarks = ({ step }: { step: number }) => (
  <ol aria-label={t.step(step + 1, STEPS.length)} className="flex gap-2">
    {STEPS.map((name, index) => (
      <li key={name} aria-current={index === step ? 'step' : undefined} className="flex-1 space-y-1">
        <span className={`block h-1 rounded-full ${index <= step ? 'bg-accent-fg' : 'bg-line'}`} />
        <span className={`block text-caption ${index === step ? 'font-semibold text-fg' : 'text-muted'}`}>{name}</span>
      </li>
    ))}
  </ol>
);

/**
 * A group made in three steps: the people, then its name, photo and description, then its settings. Back keeps
 * every choice, and Create makes the group in one call, checked before it exists, then opens it.
 */
export const NewGroupDialog = ({ onClose }: { onClose: () => void }) => {
  const [step, setStep] = useState(0);
  const draft = useGroupDraft(onClose);
  const { choices, change } = draft;
  const last = step === STEPS.length - 1;
  const blocked = step >= 1 && !choices.title.trim();
  return (
    <Modal title={roomDialogStrings.newRoomTitle} onClose={onClose}>
      <StepMarks step={step} />
      {step === 0 ? <PeopleStep chosen={choices.persons} onChosen={(persons) => change({ persons })} /> : null}
      {step === 1 ? <DetailsStep choices={choices} onChange={change} /> : null}
      {step === 2 ? <SettingsStep choices={choices} onChange={change} /> : null}
      {draft.error ? <p role="alert" className="text-label text-danger">{draft.error}</p> : null}
      <div className="flex justify-between gap-2">
        {step === 0
          ? <Button variant="ghost" onClick={onClose}>{common.cancel}</Button>
          : <Button variant="ghost" onClick={() => setStep(step - 1)}>{t.back}</Button>}
        {last ? (
          <Button disabled={draft.busy || blocked} onClick={() => void draft.create()}>
            {draft.busy ? t.creating : t.create}
          </Button>
        ) : <Button disabled={blocked} onClick={() => setStep(step + 1)}>{t.next}</Button>}
      </div>
    </Modal>
  );
};
