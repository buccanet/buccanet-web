/** Who a report names, from a member of a room, a contact or a message. */

import type { ChatMessage, Contact, MemberInfo, Report, ReportReason } from '@/sdk/types';

export interface ReportTarget {
  name: string;
  /** The person id, or the member's device id when this device never received the person's card. */
  subject: string;
  /** The person reported, once this device holds its card; only a known person can be blocked too. */
  personId: string | null;
  /** The room the report is about. */
  roomId?: string;
  /** The message quoted, when the person reports from a message. */
  messageSeq?: number;
}

/** A member of a room, unless it is one of the person's own devices. */
export const memberTarget = (roomId: string, member: MemberInfo, ownPerson: string | null): ReportTarget | null => {
  const personId = member.personId ?? null;
  if (personId !== null && personId === ownPerson) {
    return null;
  }
  return { name: member.name, subject: personId ?? member.deviceId, personId, roomId };
};

export const contactTarget = (contact: Contact): ReportTarget => ({
  name: contact.name, subject: contact.personId, personId: contact.personId,
});

/**
 * A message another person wrote, while its author is a member of the room. A message this device could not read
 * quotes nothing, so it offers no report.
 */
export const messageTarget = (
  message: ChatMessage, members: MemberInfo[], ownPerson: string | null,
): ReportTarget | null => {
  const author = members.find((member) => member.deviceId === message.senderDeviceId);
  if (message.own || message.unreadable || !author) {
    return null;
  }
  const target = memberTarget(message.roomId, author, ownPerson);
  return target ? { ...target, messageSeq: message.seq } : null;
};

/** The report the SDK files for a target, a reason and the reporter's words. */
export const reportOf = (target: ReportTarget, reason: ReportReason, details: string): Report => ({
  roomId: target.roomId,
  subject: target.subject,
  reason,
  details: details.trim() || undefined,
  messageSeqs: target.messageSeq === undefined ? [] : [target.messageSeq],
});
