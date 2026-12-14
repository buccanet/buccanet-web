import type { MemberInfo, RoomInfo } from '@/sdk/types';

/** Roles mean something in a group only: in a direct chat both persons hold the chat, as its admins. */
export const hasRoles = (room: RoomInfo): boolean => !room.peer;

/** A member shows the admin mark in a group where it administers. */
export const showsAdmin = (room: RoomInfo, member: MemberInfo): boolean => hasRoles(room) && member.admin;
