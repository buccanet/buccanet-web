import { Modal } from '@/components/ui/Modal';
import { NotificationSettingsSection } from '@/features/notifications/components/NotificationSettingsSection';

import { roomStrings } from '../constants/roomStrings';
import { PrivacySection } from './PrivacySection';

/** The person's settings on all its devices: how rooms notify, and what this device shares. */
export const SettingsDialog = ({ onClose }: { onClose: () => void }) => (
  <Modal title={roomStrings.settings} onClose={onClose}>
    <NotificationSettingsSection />
    <hr className="border-line" />
    <PrivacySection />
  </Modal>
);
