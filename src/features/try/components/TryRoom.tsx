import { useEffect, useState, type ReactNode } from 'react';

import { Modal } from '@/components/ui/Modal';
import { useBuccanet } from '@/sdk/useBuccanet';

import { RoomConversation } from '../../chat/components/Conversation';
import { MembersList } from '../../chat/components/MembersPanel';
import { PublicRoomNotice } from '../../chat/components/PublicRoomNotice';
import { RulesDialog } from '../../chat/components/RulesDialog';
import { tryStrings as t } from '../constants/strings';
import { useAgentRunner } from '../hooks/useAgentRunner';
import { useInstructions } from '../hooks/useInstructions';
import { useWallet } from '../hooks/useWallet';
import { AgentCommandBar } from './AgentCommandBar';
import { AgentPanel } from './AgentPanel';
import { TryRoomHeader, type TryDialog } from './TryRoomHeader';

const OpeningRoom = () => (
  <main className="grid min-h-full place-items-center font-mono text-label text-muted">{t.openingRoom}</main>
);

const AgentAside = ({ children }: { children: ReactNode }) => (
  <aside
    aria-label={t.yourAgent}
    className="scroll-thin w-80 shrink-0 overflow-y-auto border-s border-line p-5 max-lg:hidden"
  >
    {children}
  </aside>
);

/**
 * The Try it room, seen by the visitor's agent: the conversation, the bar where the visitor tells
 * the agent what to do, and the agent's panel beside it.
 */
export const TryRoom = ({ roomId }: { roomId: string }) => {
  const state = useBuccanet();
  const connection = useWallet();
  const { runner, state: runnerState } = useAgentRunner(roomId);
  const [instructions, setInstructions] = useInstructions();
  const [dialog, setDialog] = useState<TryDialog | null>(null);
  const room = state.rooms.find((candidate) => candidate.roomId === roomId);
  const me = state.me;

  useEffect(() => {
    runner?.setInstructions(instructions);
  }, [runner, instructions]);

  if (!room || !me) {
    return <OpeningRoom />;
  }
  const panel = (
    <AgentPanel
      name={me.name} photo={me.photo} connection={connection} runner={runner} state={runnerState}
      instructions={instructions} onInstructions={setInstructions}
    />
  );
  const close = () => setDialog(null);
  return (
    <div className="flex h-full">
      <section className="flex min-w-0 flex-1 flex-col">
        <TryRoomHeader room={room} name={me.name} onOpen={setDialog} />
        {room.listed ? <PublicRoomNotice /> : null}
        <RoomConversation roomId={room.roomId} me={me.deviceId} members={room.members} />
        <AgentCommandBar name={me.name} runner={runner} />
      </section>
      <AgentAside>{panel}</AgentAside>
      {dialog === 'people' ? (
        <Modal title={t.people} onClose={close}><MembersList room={room} pending={[]} me={me.deviceId} /></Modal>
      ) : null}
      {dialog === 'rules' ? <RulesDialog room={room} onClose={close} /> : null}
      {dialog === 'agent' ? <Modal title={t.yourAgent} onClose={close}>{panel}</Modal> : null}
    </div>
  );
};
