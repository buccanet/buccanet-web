import { Button } from '@/components/ui/Button';
import { ChoiceList } from '@/components/ui/ChoiceList';
import { Modal } from '@/components/ui/Modal';
import { TextArea } from '@/components/ui/TextArea';
import { Toggle } from '@/components/ui/Toggle';

import { DETAILS_MAX, REPORT_REASONS } from '../constants/reasons';
import { useReportForm } from '../hooks/useReportForm';
import type { ReportTarget } from '../utils/reportTarget';

interface ReportDialogProps {
  target: ReportTarget;
  onClose: () => void;
}

/** What the report hands the Buccanet maintainers, which the relay otherwise never reads. */
const Disclosure = ({ target }: { target: ReportTarget }) => (
  <div className="space-y-2 text-sm leading-relaxed text-chalk-2">
    <p>
      The Buccanet maintainers receive {target.name}&apos;s name and devices, the reason and your words.
      {target.messageSeq === undefined ? null : ' The report quotes the text of this message.'}
    </p>
    <p>{target.name} gets no notice of the report.</p>
  </div>
);

/** Reports a person to the Buccanet maintainers, from a member, a contact or one of the person's messages. */
export const ReportDialog = ({ target, onClose }: ReportDialogProps) => {
  const form = useReportForm(target, onClose);
  const title = target.messageSeq === undefined ? `Report ${target.name}` : `Report ${target.name}'s message`;
  return (
    <Modal title={title} onClose={onClose}>
      <Disclosure target={target} />
      <ChoiceList label="Reason" choices={REPORT_REASONS} value={form.reason} onChange={form.setReason} />
      <TextArea
        id="report-details" label="Details" hint="Optional. What happened, in your own words." rows={3}
        maxLength={DETAILS_MAX} value={form.details} onChange={(event) => form.setDetails(event.target.value)}
      />
      {form.canBlock ? (
        <Toggle
          label={`Also block ${target.name}`}
          hint="They leave your contacts, and your devices delete their invitations unread."
          checked={form.alsoBlock} onChange={form.setAlsoBlock}
        />
      ) : null}
      {form.error ? <p role="alert" className="text-sm text-danger">{form.error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" disabled={form.busy} onClick={onClose}>Cancel</Button>
        <Button disabled={form.busy || !form.reason} onClick={() => void form.send()}>
          {form.busy ? 'Sending…' : 'Send report'}
        </Button>
      </div>
    </Modal>
  );
};
