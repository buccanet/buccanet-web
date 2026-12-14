import { useState } from 'react';
import { Keyboard } from 'lucide-react';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { shortcutLabel } from '@/components/ui/shortcuts';
import { NotificationSettingsSection } from '@/features/notifications/components/NotificationSettingsSection';

import { roomStrings } from '../constants/roomStrings';
import { SHORTCUTS } from '../constants/shortcuts';
import { shortcutStrings } from '../constants/shortcutStrings';
import { PrivacySection } from './PrivacySection';
import { ShortcutsDialog } from './ShortcutsDialog';

/** The person's settings on all its devices: how rooms notify, what this device shares, and the shortcuts sheet. */
export const SettingsDialog = ({ onClose }: { onClose: () => void }) => {
  const [shortcuts, setShortcuts] = useState(false);
  return (
    <Modal title={roomStrings.settings} onClose={onClose}>
      <NotificationSettingsSection />
      <hr className="border-line" />
      <PrivacySection />
      <hr className="border-line" />
      <Button variant="ghost" className="w-full justify-between" onClick={() => setShortcuts(true)}>
        <span className="flex items-center gap-2"><Icon icon={Keyboard} />{shortcutStrings.open}</span>
        <kbd className="font-mono text-caption">{shortcutLabel(SHORTCUTS.help)}</kbd>
      </Button>
      {shortcuts ? <ShortcutsDialog onClose={() => setShortcuts(false)} /> : null}
    </Modal>
  );
};
