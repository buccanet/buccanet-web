/**
 * Shows and takes away the page's notifications: through the service worker where the browser has one, so a
 * message's notification can carry a reply field, else through the page's own Notification.
 */

import { notificationStrings as t } from '../constants/notificationStrings';

export interface Shown {
  title: string;
  body: string;
  /** One notification per tag: a new one replaces it. */
  tag: string;
  roomId: string;
  /** Offers a reply typed in the notification itself, where the browser supports it. */
  replyable: boolean;
}

/** The page's own notifications, by tag, where no service worker shows them. */
const pageShown = new Map<string, Notification>();

let registering: Promise<ServiceWorkerRegistration | null> | null = null;

/** Registers the service worker once; null where the browser has none or refuses it. */
export const workerRegistration = (): Promise<ServiceWorkerRegistration | null> => {
  registering ??= 'serviceWorker' in navigator
    ? navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.ready, () => null)
    : Promise.resolve(null);
  return registering;
};

/** A reply field in the notification, which Chrome shows where its platform has one. */
const replyAction = { action: 'reply', type: 'text', title: t.reply, placeholder: t.replyPlaceholder };

export const showNotification = async (note: Shown, open: (roomId: string) => void): Promise<void> => {
  const registration = await workerRegistration();
  const options = { body: note.body, tag: note.tag, icon: '/favicon.png', data: { roomId: note.roomId } };
  if (registration) {
    const actions = note.replyable ? [replyAction] : [];
    await registration.showNotification(note.title, { ...options, actions } as NotificationOptions);
    return;
  }
  pageShown.get(note.tag)?.close();
  const notification = new Notification(note.title, options);
  notification.onclick = () => {
    window.focus();
    open(note.roomId);
    notification.close();
  };
  pageShown.set(note.tag, notification);
};

/** Takes away the notification of a tag, as when its room was read on any device. */
export const closeNotification = async (tag: string): Promise<void> => {
  pageShown.get(tag)?.close();
  pageShown.delete(tag);
  const registration = await workerRegistration();
  (await registration?.getNotifications({ tag }))?.forEach((notification) => notification.close());
};
