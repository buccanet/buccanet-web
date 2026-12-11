import { Button } from '@/components/ui/Button';
import { ChoiceList } from '@/components/ui/ChoiceList';
import { Modal } from '@/components/ui/Modal';
import { TextArea } from '@/components/ui/TextArea';
import { Toggle } from '@/components/ui/Toggle';
import { common } from '@/i18n/common';

import { DETAILS_MAX, REPORT_REASONS } from '../constants/reasons';
import { reportStrings as s } from '../constants/strings';
import { useReportForm } from '../hooks/useReportForm';
import type { ReportTarget } from '../utils/reportTarget';

interface ReportDialogProps {
  target: ReportTarget;
  onClose: () => void;
}

/** What the report hands the Buccanet maintainers, which the relay otherwise never reads. */
const Disclosure = ({ target }: { target: ReportTarget }) => (
  <div className="space-y-2 text-label leading-relaxed text-muted">
    <p>
      {s.disclosure(target.name)}
      {target.messageSeq === undefined ? null : ` ${s.quotesMessage}`}
    </p>
    <p>{s.noNotice(target.name)}</p>
  </div>
);

/** Reports a person to the Buccanet maintainers, from a member, a contact or one of the person's messages. */
export const ReportDialog = ({ target, onClose }: ReportDialogProps) => {
  const form = useReportForm(target, onClose);
  const title = target.messageSeq === undefined ? s.title(target.name) : s.messageTitle(target.name);
  return (
    <Modal title={title} onClose={onClose}>
      <Disclosure target={target} />
      <ChoiceList label={s.reason} choices={REPORT_REASONS} value={form.reason} onChange={form.setReason} />
      <TextArea
        id="report-details" label={s.details} hint={s.detailsHint} rows={3}
        maxLength={DETAILS_MAX} value={form.details} onChange={(event) => form.setDetails(event.target.value)}
      />
      {form.canBlock ? (
        <Toggle
          label={s.alsoBlock(target.name)} hint={s.alsoBlockHint} checked={form.alsoBlock}
          onChange={form.setAlsoBlock}
        />
      ) : null}
      {form.error ? <p role="alert" className="text-label text-danger">{form.error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" disabled={form.busy} onClick={onClose}>{common.cancel}</Button>
        <Button disabled={form.busy || !form.reason} onClick={() => void form.send()}>
          {form.busy ? s.sending : s.send}
        </Button>
      </div>
    </Modal>
  );
};
