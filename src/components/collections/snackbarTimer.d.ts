export const ACTION_MIN_MS: 10000;
export function messageDuration(item: {duration?: number | null; action?: unknown} | undefined, hostDuration: number | null | undefined): number | null;
export function consume(remaining: number, elapsed: number): number;
