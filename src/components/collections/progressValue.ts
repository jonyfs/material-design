/**
 * The value of a determinate progress indicator, as a 0-1 fraction. react-native-web 0.21 drops
 * `accessibilityValue`, so the web also gets the same numbers as `aria-value*` (spread through `webProps`).
 */
export type ProgressValue = {min: number; max: number; now: number};

export function progressValue(value: number, indeterminate: boolean): ProgressValue | undefined {
  if (indeterminate) return undefined;
  const now = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  return {min: 0, max: 1, now};
}

export function ariaValue(v: ProgressValue | undefined): Record<string, number> {
  return v ? {'aria-valuemin': v.min, 'aria-valuemax': v.max, 'aria-valuenow': v.now} : {};
}
