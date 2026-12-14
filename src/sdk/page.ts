import type { BuccanetClient } from './pkg/buccanet.js';

/**
 * Away while the page is hidden, which the rooms hear with their next heartbeat, and the browser's network state,
 * which tells Offline from Connecting. Returns what stops following them.
 */
export const followPage = (instance: BuccanetClient, onNetwork: (online: boolean) => void): (() => void) => {
  const visibility = () => instance.setAway(document.hidden);
  const network = () => onNetwork(navigator.onLine);
  visibility();
  network();
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('online', network);
  window.addEventListener('offline', network);
  return () => {
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('online', network);
    window.removeEventListener('offline', network);
  };
};
