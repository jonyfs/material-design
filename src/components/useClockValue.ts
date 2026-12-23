import React from 'react';

/** How often the clock is read. A reading that did not change renders nothing. */
const EVERY_MS = 10_000;
export const everyFewSeconds = (tick: () => void) => {
  const id = setInterval(tick, EVERY_MS);
  return () => clearInterval(id);
};
const onServer = () => null;

/**
 * A value read from the clock, such as the whole minutes since a start. The component renders again only when `read`
 * gives a new value, so `read` must round: a raw `Date.now()` is new every time it is asked.
 *
 * Null on the server and in the render that hydrates its markup, whose clock is not this one. The first real value
 * comes right after, before paint where React can.
 */
export function useClockValue<T extends string | number | null>(read: () => T): T | null {
  return React.useSyncExternalStore<T | null>(everyFewSeconds, read, onServer);
}
