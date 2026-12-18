/**
 * The value of a determinate progress indicator, as a whole percent (0-100), like LinearWavyProgress.
 * React Native Android reads `accessibilityValue` with `asInt()`, so a 0-1 fraction would always be
 * announced as 0 percent. react-native-web 0.21 drops `accessibilityValue`, so the web also gets the
 * same numbers as `aria-value*` (spread through `webProps`).
 */
export type ProgressValue = {min: number; max: number; now: number};

export function progressValue(value: number, indeterminate: boolean): ProgressValue | undefined {
  if (indeterminate) return undefined;
  const fraction = Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
  return {min: 0, max: 100, now: Math.round(fraction * 100)};
}

export function ariaValue(v: ProgressValue | undefined): Record<string, number> {
  return v ? {'aria-valuemin': v.min, 'aria-valuemax': v.max, 'aria-valuenow': v.now} : {};
}
