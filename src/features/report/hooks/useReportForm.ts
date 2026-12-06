import { useState } from 'react';

import type { ReportReason } from '@/sdk/types';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { reportAndBlock } from '../actions';
import { reportErrorText } from '../utils/reportErrors';
import { reportOf, type ReportTarget } from '../utils/reportTarget';

const SENT = 'Report sent. The Buccanet maintainers review it within 24 hours.';

/**
 * The report dialog's form: a reason, the person's own words and Also block, on by default for a person this device
 * can block. Once the report is sent, the app's notice confirms it and the dialog closes.
 */
export const useReportForm = (target: ReportTarget, onClose: () => void) => {
  const session = useSession();
  const state = useBuccanet();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const blocked = state.blocked.some((person) => person.personId === target.personId);
  const canBlock = target.personId !== null && !blocked;
  const send = async () => {
    if (!reason) {
      return;
    }
    setBusy(true);
    setError(null);
    const block = canBlock && alsoBlock ? target.personId : null;
    await reportAndBlock(session, reportOf(target, reason, details), block).then(({ blocked: done }) => {
      const failedBlock = block && !done ? ` Blocking ${target.name} didn't work. Try Block again.` : '';
      session.showNotice(`${SENT}${failedBlock}`);
      onClose();
    }, (cause: unknown) => {
      setError(reportErrorText(cause));
      setBusy(false);
    });
  };
  return { reason, setReason, details, setDetails, alsoBlock, setAlsoBlock, canBlock, busy, error, send };
};
