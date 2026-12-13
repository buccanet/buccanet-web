/**
 * The emoji a person just picked, flying from the picker to its pill under the message: the picker records where
 * the emoji stood, and the pill, once it shows the person's reaction, moves from there into its place. Flights
 * expire soon, so a reaction that comes back much later never flies, and reduced motion keeps every pill still.
 */

const FRESH_MS = 3000;
const DURATION_MS = 420;

const flights = new Map<string, { from: DOMRect; at: number }>();

const keyOf = (messageId: string, emoji: string): string => `${messageId} ${emoji}`;

/** Records where an emoji was picked to react to a message. */
export const launchReaction = (messageId: string, emoji: string, from: DOMRect): void => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    flights.set(keyOf(messageId, emoji), { from, at: Date.now() });
  }
};

/** Flies a pill in from where its emoji was picked, when it was picked a moment ago. */
export const landReaction = (pill: HTMLElement, messageId: string, emoji: string): void => {
  const key = keyOf(messageId, emoji);
  const flight = flights.get(key);
  flights.delete(key);
  if (!flight || Date.now() - flight.at > FRESH_MS) {
    return;
  }
  const to = pill.getBoundingClientRect();
  const dx = flight.from.left + flight.from.width / 2 - (to.left + to.width / 2);
  const dy = flight.from.top + flight.from.height / 2 - (to.top + to.height / 2);
  pill.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(1.6)`, opacity: 0.9 },
      { transform: 'translate(0, 0) scale(1.1)', opacity: 1, offset: 0.8 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: DURATION_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  );
};
