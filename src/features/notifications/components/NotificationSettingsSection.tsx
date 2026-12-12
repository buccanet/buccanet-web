import { ChoiceList } from '@/components/ui/ChoiceList';
import { Toggle } from '@/components/ui/Toggle';
import { roomListStrings } from '@/features/rooms/constants/roomListStrings';
import type { NotificationLevel } from '@/sdk/types';

import { notificationStrings as t } from '../constants/notificationStrings';
import { useNotificationDefaults } from '../hooks/useNotificationDefaults';

const LEVELS: NotificationLevel[] = ['every', 'tenMinutes', 'hourly', 'mentions', 'off'];
const CHOICES = LEVELS.map((level) => ({ value: level, label: roomListStrings.levels[level] }));

/**
 * How rooms notify unless they have a level of their own: one level for direct chats, one for groups, and whether
 * reactions to the person's messages notify. Every device of the person follows.
 */
export const NotificationSettingsSection = () => {
  const { defaults, change } = useNotificationDefaults();
  return (
    <section aria-label={t.settingsTitle} className="space-y-4">
      <h3 className="text-body font-semibold">{t.settingsTitle}</h3>
      <p className="text-label text-muted">{t.settingsHint}</p>
      {defaults ? (
        <>
          <ChoiceList
            label={t.direct} choices={CHOICES} value={defaults.direct} onChange={(direct) => change({ direct })}
          />
          <ChoiceList
            label={t.groups} choices={CHOICES} value={defaults.groups} onChange={(groups) => change({ groups })}
          />
          <Toggle
            label={t.reactions} hint={t.reactionsHint} checked={defaults.reactions}
            onChange={(reactions) => change({ reactions })}
          />
        </>
      ) : null}
    </section>
  );
};
