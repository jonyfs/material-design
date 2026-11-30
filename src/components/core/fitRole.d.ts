export const DEFAULT_FIT_ROLES: readonly string[];
export function fitLadder(roles?: readonly string[], minRole?: string): string[];
export function pickRole(
  widths: ReadonlyArray<number | undefined | null>,
  available: number | undefined,
  tolerance?: number,
): {index: number; truncate: boolean} | null;
