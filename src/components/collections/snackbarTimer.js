/** Timing rules for SnackbarHost, free of React so they can be unit tested. */

/** M3 gives a snackbar with an action 4 to 10 s; the longest is used so the action can be reached. */
export const ACTION_MIN_MS = 10000;

/**
 * How long a message stays. An explicit `duration` (a number, or null to stay) always wins. Otherwise the
 * host's duration, but never less than ACTION_MIN_MS when the message has an action. A null host duration
 * keeps the message.
 */
export function messageDuration(item, hostDuration) {
  if (item && item.duration !== undefined) return item.duration;
  if (hostDuration === null || hostDuration === undefined) return null;
  return item && item.action ? Math.max(hostDuration, ACTION_MIN_MS) : hostDuration;
}

/** Time left after `elapsed` ms of display (used to resume after a hover or focus pause). */
export function consume(remaining, elapsed) {
  return Math.max(0, remaining - Math.max(0, elapsed));
}
