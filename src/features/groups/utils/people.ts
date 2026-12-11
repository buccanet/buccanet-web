/** The people a new group can invite: the person's contacts and the people it shares a room with. Pure. */

import type { Contact, DeviceKind, RoomInfo } from '@/sdk/types';

export interface Person {
  personId: string;
  name: string;
  kind: DeviceKind;
  photo?: string | null;
  /**
   * False for a contact without a mailbox yet, which no invitation reaches. The core says it of contacts only; for
   * other members it stays unsaid and createGroup checks it before the group exists.
   */
  invitable?: boolean;
}

/** Contacts first, then the other members of the person's rooms, once each, leaving out blocked persons. */
export const invitablePeople = (contacts: Contact[], blocked: Contact[], rooms: RoomInfo[]): Person[] => {
  const left = new Set(blocked.map((person) => person.personId));
  const found = new Map<string, Person>();
  contacts.filter((contact) => !contact.blocked).forEach((contact) => found.set(contact.personId, contact));
  rooms.filter((room) => !room.devices).flatMap((room) => room.members).forEach((member) => {
    if (member.personId && !member.own && !found.has(member.personId)) {
      const { personId, name, kind, photo } = member;
      found.set(member.personId, { personId, name, kind, photo });
    }
  });
  return [...found.values()].filter((person) => !left.has(person.personId));
};

/** The people whose name holds the query, in any case and accents aside; everyone for an empty query. */
export const matchingPeople = (people: Person[], query: string): Person[] => {
  const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const needle = fold(query.trim());
  return needle ? people.filter((person) => fold(person.name).includes(needle)) : people;
};
