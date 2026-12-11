import { useState } from 'react';
import { useNavigate } from 'react-router';

import type { RoomSettingsValues } from '@/features/rooms/components/RoomSettingsFields';
import { NO_AGENT_BURST } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { createGroup } from '../api/groups';

/** Everything the person chose across the steps; going back keeps all of it. */
export interface GroupChoices {
  persons: string[];
  title: string;
  description: string;
  /** The photo, squared and compressed, with an object URL to show it. */
  photo: { bytes: Uint8Array; url: string } | null;
  approval: boolean;
  maxMembers: number;
  settings: RoomSettingsValues;
}

/** A new room's defaults: joins wait for an admin, 32 members, everyone writes, messages stay, history shared. */
const DEFAULTS: GroupChoices = {
  persons: [], title: '', description: '', photo: null, approval: true, maxMembers: 32,
  settings: { adminsOnly: false, disappearingSecs: 0, shareHistory: true },
};

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

/** The choices of a group being made, and its creation in one call that opens the room. */
export const useGroupDraft = (onCreated: () => void) => {
  const session = useSession();
  const navigate = useNavigate();
  const [choices, setChoices] = useState<GroupChoices>(DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const change = (patch: Partial<GroupChoices>) => setChoices((held) => ({ ...held, ...patch }));
  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const room = await createGroup(session, {
        title: choices.title.trim(), description: choices.description.trim() || undefined,
        photo: choices.photo?.bytes, persons: choices.persons, settings: choices.settings,
        policy: { approval: choices.approval, maxMembers: choices.maxMembers, agentBurst: NO_AGENT_BURST },
      });
      onCreated();
      await navigate(`/chat/${room.roomId}`);
    } catch (cause) {
      setError(messageOf(cause));
      setBusy(false);
    }
  };
  return { choices, change, create, busy, error };
};

export type GroupDraftState = ReturnType<typeof useGroupDraft>;
