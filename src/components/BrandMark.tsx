/**
 * The Buccanet symbol, drawn from the core's design (`design/logo/buccanet-symbol-*.svg`) in the theme's colours: the
 * mainsail in the text colour and the jib in the accent, so it reads on a light ground as on a dark one.
 */
export const BrandMark = ({ size = 24, className = '' }: { size?: number; className?: string }) => (
  <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden focusable={false} className={`shrink-0 ${className}`}>
    <path d="M35 2V60H60A25 58 0 0 0 35 2Z" className="fill-fg" />
    <path d="M29 14V60H4Z" className="fill-accent-fg" />
  </svg>
);
