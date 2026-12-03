import type { DeviceKind } from '@/sdk/types';

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

const SHAPES: Record<DeviceKind, string> = {
  agent: 'rounded-lg bg-agent/15 font-mono text-agent ring-1 ring-agent/60',
  human: 'rounded-full bg-signal/15 text-signal',
};

interface AvatarProps {
  name: string;
  kind: DeviceKind;
  size?: number;
  /** The URL of the photo; the initials show without one. */
  src?: string;
}

/** People are round, agents are square with a ring: the shape says who is talking, with a photo or without. */
export const Avatar = ({ name, kind, size = 36, src }: AvatarProps) => (
  <span
    aria-hidden
    style={{ width: size, height: size }}
    className={`inline-flex shrink-0 items-center justify-center overflow-hidden text-xs font-semibold ${SHAPES[kind]}`}
  >
    {src ? <img src={src} alt="" className="size-full object-cover" draggable={false} /> : initials(name)}
  </span>
);
