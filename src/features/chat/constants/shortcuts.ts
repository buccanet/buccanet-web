import type { Shortcut } from '@/components/ui/shortcuts';

/** The app's keyboard shortcuts, as the shortcuts sheet lists them. */
export const SHORTCUTS = {
  search: { modifier: 'primary', key: 'k' },
  roomSearch: { modifier: 'primary', key: 'f' },
  previousRoom: { modifier: 'alt', key: 'ArrowUp' },
  nextRoom: { modifier: 'alt', key: 'ArrowDown' },
  help: { modifier: 'primary', key: '/' },
} as const satisfies Record<string, Shortcut>;
