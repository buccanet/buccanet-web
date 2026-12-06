/** Reports to the relay's operator, through the SDK client of the person's device. */

import { blockPerson } from '@/features/contacts/actions';
import type { DeviceSession } from '@/sdk/session';
import type { Report } from '@/sdk/types';

/** Files the report and returns its id. Reporting blocks nobody. */
export const fileReport = async (session: DeviceSession, report: Report): Promise<string> =>
  session.requireClient().report(report);

/** Files the report, then blocks the person when asked. Resolves to whether the block went through. */
export const reportAndBlock = async (
  session: DeviceSession, report: Report, block: string | null,
): Promise<{ blocked: boolean }> => {
  await fileReport(session, report);
  if (!block) {
    return { blocked: false };
  }
  return blockPerson(session, block).then(() => ({ blocked: true }), () => ({ blocked: false }));
};
