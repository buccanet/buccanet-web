import { formatClock } from '@/i18n/dates';

import { tryStrings as t } from '../constants/strings';
import type { ActivityKind } from '../services/activityNotes';
import type { Activity } from '../services/agentRunner';

const TONE: Record<ActivityKind, string> = {
  asked: 'text-fg',
  answered: 'text-accent-fg',
  quiet: 'text-muted',
  held: 'text-warn',
  waiting: 'text-warn',
  error: 'text-danger',
};

/** What the agent did lately, newest first. */
export const ActivityList = ({ activity }: { activity: Activity[] }) => (
  <section className="space-y-2" aria-live="polite">
    <h3 className="text-caption font-semibold uppercase text-muted">{t.activityTitle}</h3>
    {activity.length === 0 ? (
      <p className="text-caption text-muted">{t.activityEmpty}</p>
    ) : (
      <ul className="space-y-2">
        {activity.map((entry) => (
          <li key={entry.id} className={`text-caption ${TONE[entry.kind]}`}>
            <span className="font-mono text-muted">{formatClock(new Date(entry.at))}</span> {entry.text}
          </li>
        ))}
      </ul>
    )}
  </section>
);
