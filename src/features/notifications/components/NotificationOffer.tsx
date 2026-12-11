import { useState } from 'react';
import { Bell } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';

import { notificationStrings as t } from '../constants/notificationStrings';

const DISMISSED = 'buccanet-notifications-offer-dismissed';

const offerable = (): boolean =>
  'Notification' in window && Notification.permission === 'default' && localStorage.getItem(DISMISSED) === null;

/** Above the room list until the person answers: the browser's notifications, asked for only on a tap. */
export const NotificationOffer = () => {
  const [open, setOpen] = useState(offerable);
  if (!open) {
    return null;
  }
  const dismiss = () => {
    localStorage.setItem(DISMISSED, '1');
    setOpen(false);
  };
  return (
    <section className="mx-4 mt-3 flex gap-3 rounded-control border border-line bg-raised p-3">
      <Icon icon={Bell} className="mt-1 text-accent-fg" />
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-label font-semibold">{t.offerTitle}</p>
        <p className="text-caption text-muted">{t.offerBody}</p>
        <div className="flex gap-2">
          <Button size="small" onClick={() => void Notification.requestPermission().finally(() => setOpen(false))}>
            {t.turnOn}
          </Button>
          <Button size="small" variant="ghost" onClick={dismiss}>{t.notNow}</Button>
        </div>
      </div>
    </section>
  );
};
