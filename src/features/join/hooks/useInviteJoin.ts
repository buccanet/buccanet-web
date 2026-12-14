import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import type { Snapshot } from '@/sdk/session';
import type { InvitePreview } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { previewInvite, requestJoin } from '../../chat/actions';
import { joinStrings as t } from '../constants/strings';

export type JoinStage = 'preview' | 'waiting' | 'failed' | 'declined';

/** The code of a join asked by a device already in the room. */
const ALREADY_MEMBER = 'already_member';

const messageOf = (cause: unknown): string => (cause instanceof Error ? cause.message : String(cause));

const codeOf = (cause: unknown): string | undefined => (cause as { code?: string } | null)?.code;

/** The room an invite leads to, read once; null until it is, and the failure's words when it cannot be. */
const usePreview = (invite: string, onFailure: (cause: unknown) => void) => {
  const session = useSession();
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const failed = useRef(onFailure);
  useEffect(() => {
    failed.current = onFailure;
  });
  useEffect(() => {
    previewInvite(session, invite).then(setPreview, (cause: unknown) => failed.current(cause));
  }, [session, invite]);
  return preview;
};

/**
 * Where the page stands, from what the device keeps across reloads: a request of this device still waiting for the
 * room, or turned down, outranks the page's own stage.
 */
const shownStage = (stage: JoinStage, roomId: string | undefined, state: Snapshot): JoinStage => {
  if (roomId && state.declined.some((held) => held.roomId === roomId)) {
    return 'declined';
  }
  return roomId && state.waiting.some((held) => held.roomId === roomId) ? 'waiting' : stage;
};

/**
 * Reads an invite, asks to join on request, and opens the room once the device is let in; a device already in the
 * room is offered to open it.
 */
export const useInviteJoin = (invite: string) => {
  const navigate = useNavigate();
  const state = useBuccanet();
  const session = useSession();
  const [stage, setStage] = useState<JoinStage>('preview');
  const [error, setError] = useState<string | null>(null);
  const fail = (cause: unknown) => {
    setStage('failed');
    setError(messageOf(cause));
  };
  const preview = usePreview(invite, fail);
  const shown = shownStage(stage, preview?.roomId, state);
  const open = () => preview && navigate(`/chat/${preview.roomId}`, { replace: true });
  const letIn = preview !== null && shown === 'waiting' && state.rooms.some((room) => room.roomId === preview.roomId);
  useEffect(() => {
    if (letIn && preview) {
      navigate(`/chat/${preview.roomId}`, { replace: true });
    }
  }, [letIn, preview, navigate]);

  // A device already in the room asks nothing: the room opens.
  const ask = () => requestJoin(session, invite).then(() => {
    setStage('waiting');
    void session.refreshWaiting();
  }, (cause: unknown) => {
    if (codeOf(cause) === ALREADY_MEMBER && preview) {
      open();
      return;
    }
    fail(cause);
  });
  const shownError = shown === 'declined' ? t.declined : error;
  return { preview, stage: shown, error: shownError, ask, open, name: state.me?.name ?? '' };
};
