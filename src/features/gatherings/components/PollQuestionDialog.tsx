import { useState } from 'react';

import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { TextField } from '@/components/ui/TextField';
import { common } from '@/i18n/common';
import type { ChatMessage } from '@/sdk/types';
import { useSession } from '@/sdk/useBuccanet';

import { editPoll } from '../api/gatherings';
import { gatheringStrings as t } from '../constants/gatheringStrings';

interface PollQuestionDialogProps {
  message: ChatMessage;
  /** The question the poll asks now. */
  question: string;
  /** Takes the poll as the new question left it. */
  onChanged: (message: ChatMessage) => void;
  onClose: () => void;
}

/** The author gives a poll a new question within the edit window; its options and answers stay. */
export const PollQuestionDialog = ({ message, question: asked, onChanged, onClose }: PollQuestionDialogProps) => {
  const session = useSession();
  const [question, setQuestion] = useState(asked);
  return (
    <ConfirmDialog
      title={t.editQuestion} confirmLabel={common.save} onClose={onClose}
      onConfirm={() => editPoll(session, message.roomId, message.id, question.trim()).then(onChanged)}
    >
      <TextField
        id="poll-question-edit" label={t.question} value={question} autoFocus
        onChange={(event) => setQuestion(event.target.value)}
      />
    </ConfirmDialog>
  );
};
