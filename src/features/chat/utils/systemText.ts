/** The sentence a room event reads as among the messages. */

import { formatSpan } from '@/i18n/dates';
import type { SystemEvent } from '@/sdk/roomTypes';

import { systemStrings as t } from '../constants/systemStrings';

export const systemText = (event: SystemEvent): string => {
  switch (event.type) {
    case 'memberJoined':
      return t.joined(event.name);
    case 'memberLeft':
      return t.left(event.name);
    case 'adminAdded':
      return t.adminAdded(event.name);
    case 'adminRemoved':
      return t.adminRemoved(event.name);
    case 'titleChanged':
      return t.title(event.title);
    case 'descriptionChanged':
      return t.description;
    case 'photoChanged':
      return t.photo;
    case 'adminsOnly':
      return event.on ? t.adminsOnlyOn : t.adminsOnlyOff;
    case 'disappearing':
      return event.secs > 0 ? t.disappearingOn(formatSpan(event.secs)) : t.disappearingOff;
    case 'historySharing':
      return event.on ? t.historyOn : t.historyOff;
  }
};
