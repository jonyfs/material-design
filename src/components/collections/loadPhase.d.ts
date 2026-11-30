export type LoadState = 'loading' | 'error' | 'ready';
export type LoadPhase = 'loading' | 'slow' | 'error' | 'ready';
export interface LoadLabels {
  loading?: string;
  slow?: string;
  error?: string;
  ready?: string;
}
export const DEFAULT_SLOW_AFTER_MS: 8000;
export function loadPhase(state: LoadState, elapsedMs: number, slowAfterMs?: number): LoadPhase;
export function untilSlow(state: LoadState, elapsedMs: number, slowAfterMs?: number): number | null;
export function loadAnnouncement(phase: LoadPhase, labels?: LoadLabels): string;
