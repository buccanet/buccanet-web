import type { ChatMessage } from '@/sdk/types';

import { systemText } from '../../utils/systemText';

/** What happened to the room, centred and quiet among the messages; `me` is this device's id. */
export const SystemLine = ({ message, me }: { message: ChatMessage; me: string }) =>
  message.system ? (
    <p className="flex justify-center px-6 pt-3 pb-1">
      <span className="rounded-full bg-raised px-3 py-1 text-center text-caption text-muted">
        {systemText(message.system, me)}
      </span>
    </p>
  ) : null;
