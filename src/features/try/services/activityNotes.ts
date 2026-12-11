/** The lines the visitor's agent writes in its activity, from what a turn ended with, in the page's language. */

import type { QuestionStop } from '@tensorpass/aiconnect';

import { formatClock } from '@/i18n/dates';

import { TURNS_PER_HOUR } from '../constants/agentBudget';
import { tryStrings } from '../constants/strings';
import type { TurnOutcome } from './agentTurn';
import type { LeftOutReason } from './transcriptScreen';

export type ActivityKind = 'asked' | 'answered' | 'quiet' | 'held' | 'waiting' | 'error';

const notes = tryStrings.notes;

/** The kind and line of a turn's outcome. */
export const outcomeNote = (outcome: TurnOutcome): [ActivityKind, string] => {
  switch (outcome.kind) {
    case 'answer':
      return ['answered', notes.answered];
    case 'silent':
      return ['quiet', notes.silent];
    case 'secret':
      return ['held', notes.secret(outcome.rule)];
    case 'echo':
      return ['held', notes.echo];
  }
};

export const BURST_NOTE = notes.burst;

export const OFFLINE_NOTE = notes.offline;

export const askedNote = (request: string): string => notes.asked(request);

/** The guard stopped the turn's prompt and the turn could not leave the stop behind. */
export const questionStopNote = (reason: QuestionStop): string => notes.questionStops[reason];

/** The guard stopped the model's answer. */
export const answerStopNote = (reason: string): string => notes.answerStopped(reason);

/** The messages a turn left out, counted by reason. */
export const leftOutNote = (reasons: readonly LeftOutReason[]): string => {
  const counts = new Map<LeftOutReason, number>();
  reasons.forEach((reason) => counts.set(reason, (counts.get(reason) ?? 0) + 1));
  const parts = [...counts].map(([reason, count]) => notes.leftOutParts[reason](count));
  return notes.leftOut(reasons.length, parts);
};

export const budgetNote = (resumeAt: number): string => notes.budget(TURNS_PER_HOUR, formatClock(new Date(resumeAt)));
