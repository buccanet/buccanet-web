import { ShieldCheck } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';

import { safetyStrings as t } from '../constants/safetyStrings';

/** The mark of a member's device the person checked by its safety number. */
export const VerifiedMark = () => (
  <span role="img" aria-label={t.verified} title={t.verified} className="inline-flex text-accent-fg">
    <Icon icon={ShieldCheck} size="0.875rem" />
  </span>
);
