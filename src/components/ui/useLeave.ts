import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

/**
 * The way out of a floating surface. `leave` marks it with `data-leaving`, whose styles run its exit transition
 * from the state it stands in, even halfway through its entry; once every transition under it ends, `onClose`
 * unmounts it. `stay` takes the leaving back, and the transition turns around from where it is. With reduced
 * motion no transition runs and the surface closes at once.
 */
export const useLeave = (surface: RefObject<HTMLElement | null>, onClose: () => void) => {
  const [leaving, setLeaving] = useState(false);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    if (!leaving) {
      return undefined;
    }
    let current = true;
    const running = surface.current?.getAnimations({ subtree: true }) ?? [];
    void Promise.allSettled(running.map((animation) => animation.finished)).then(() => {
      if (current) {
        close.current();
      }
    });
    return () => {
      current = false;
    };
  }, [leaving, surface]);
  const leave = useCallback(() => setLeaving(true), []);
  const stay = useCallback(() => setLeaving(false), []);
  return { leaving, leave, stay };
};
