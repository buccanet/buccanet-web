import type { LucideIcon } from 'lucide-react';

/** One stroke for every icon, so no icon looks heavier than its neighbour. */
const STROKE = 1.75;

interface IconProps {
  icon: LucideIcon;
  /** In `em` by default, so an icon follows the text size around it. */
  size?: number | string;
  className?: string;
}

/** An icon of the app's set (Lucide, ISC licence), decorative: the control around it carries the name. */
export const Icon = ({ icon: Glyph, size = '1.25em', className = '' }: IconProps) => (
  <Glyph aria-hidden focusable={false} size={size} strokeWidth={STROKE} className={`shrink-0 ${className}`} />
);
