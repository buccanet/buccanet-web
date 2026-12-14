import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { useShortcut } from '@/components/ui/shortcuts';

import { SHORTCUTS } from '../constants/shortcuts';

/**
 * The search shortcut: it puts the focus in the field that searches rooms, people and messages. On a phone, where
 * an open room hides the list, it goes back to the list first.
 */
export const useSearchShortcut = () => {
  const field = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [wanted, setWanted] = useState(false);
  useShortcut(SHORTCUTS.search, () => {
    // A field with no box is hidden with its list, as on a phone inside a room.
    if (field.current && field.current.getClientRects().length === 0) {
      void navigate('/');
    }
    setWanted(true);
  }, 'anywhere');
  useEffect(() => {
    if (wanted && field.current && field.current.getClientRects().length > 0) {
      field.current.focus();
      setWanted(false);
    }
  });
  return field;
};
