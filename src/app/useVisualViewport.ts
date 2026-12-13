import { useEffect } from 'react';

/**
 * Keeps the app inside the part of the window the person sees. A phone's keyboard covers the foot of the window
 * without resizing it, and the visual viewport tells how much stays visible: the app takes that height, so the
 * composer stays on the keyboard and the conversation shrinks above it, and the full height again once it closes.
 * A pinch zoom also shrinks the visual viewport; then the app keeps its size and the person pans as usual.
 */
export const useVisualViewport = (): void => {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) {
      return undefined;
    }
    const root = document.documentElement;
    const follow = () => {
      const zoomed = viewport.scale > 1.01;
      root.style.setProperty('--app-height', zoomed ? '100%' : `${viewport.height}px`);
      root.style.setProperty('--app-top', zoomed ? '0px' : `${viewport.offsetTop}px`);
    };
    follow();
    viewport.addEventListener('resize', follow);
    viewport.addEventListener('scroll', follow);
    return () => {
      viewport.removeEventListener('resize', follow);
      viewport.removeEventListener('scroll', follow);
      root.style.removeProperty('--app-height');
      root.style.removeProperty('--app-top');
    };
  }, []);
};
