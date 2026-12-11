/**
 * A local reminder 15 minutes before an event the person said they go to or may go to, shown as a notification
 * while the page is open. Each event is reminded once per page.
 */

import { gatheringStrings as t } from '../constants/gatheringStrings';
import type { ChatMessage } from '@/sdk/types';

const AHEAD_MS = 15 * 60_000;
const timers = new Map<string, number>();

/** Schedules or clears the reminder of an event message as its answer and its time stand now. */
export const scheduleReminder = (message: ChatMessage): void => {
  const event = message.event;
  window.clearTimeout(timers.get(message.id));
  timers.delete(message.id);
  if (!event || event.info.cancelled || (event.mine !== 'going' && event.mine !== 'maybe')) {
    return;
  }
  const delay = new Date(event.info.startsAt).getTime() - AHEAD_MS - Date.now();
  if (delay < 0 || delay > 2 ** 31 - 1 || !('Notification' in window)) {
    return;
  }
  timers.set(message.id, window.setTimeout(() => {
    if (Notification.permission === 'granted') {
      new Notification(t.reminder(event.info.title), { tag: `event-${message.id}`, body: event.info.location ?? '' });
    }
  }, delay));
};
