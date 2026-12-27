/** What Slider, VerticalSlider and RangeSlider share, free of React so it can be unit tested. */

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** `value` moved by `steps` steps (one percent of the range when there is no `step`), kept inside [min, max]. */
export function nudgeValue(value, steps, min, max, step) {
  return clamp(value + steps * (step || (max - min) / 100), min, max);
}

/**
 * The View props that let VoiceOver and TalkBack adjust a slider: both send `increment` and `decrement` for the
 * swipe up and down, and only to a View that lists them. `nudge` gets 1 or -1 and is the same path the arrow keys use.
 * `accessible` because iOS skips a plain View otherwise (see Badge); react-native-web does not make it a tab stop.
 */
export function sliderActions(disabled, nudge) {
  if (disabled) return {accessible: true};
  return {
    accessible: true,
    accessibilityActions: [{name: 'increment'}, {name: 'decrement'}],
    onAccessibilityAction: (e) => {
      const name = e.nativeEvent.actionName;
      if (name === 'increment') nudge(1);
      else if (name === 'decrement') nudge(-1);
    },
  };
}

/** Decimals worth showing: those of the step, or two significant places of the range when the value is continuous. */
function decimalsOf(step, range) {
  if (!step) return range >= 100 ? 0 : range >= 10 ? 1 : 2;
  const [mantissa, exponent] = String(step).split('e');
  return clamp((mantissa.split('.')[1] ?? '').length - Number(exponent ?? 0), 0, 20);
}

/** Text of the value label: `formatValue`, else the spoken `valueText`, else the number without float noise. */
export function valueLabelText({value, min, max, step, valueText, formatValue}) {
  if (formatValue) return formatValue(value);
  if (valueText !== undefined) return valueText;
  const text = value.toFixed(decimalsOf(step, max - min));
  return Number(text) === 0 ? text.replace('-', '') : text;
}

/** Leading offset of a label centred on `center`, held inside the track so it never widens the page. A label longer than the track is centred on it. */
export function labelOffset(center, labelLength, trackLength) {
  if (labelLength > trackLength) return (trackLength - labelLength) / 2;
  return clamp(center - labelLength / 2, 0, trackLength - labelLength);
}

/** M3 SliderTokens: the space between the handle and the track on each side. */
export const TRACK_GAP = 6;

/**
 * Where the two track segments stop and start around a handle that begins at `handleStart`: the active one runs from 0 to
 * `activeEnd`, the inactive one from `inactiveStart` to `length`. Either may have no size.
 */
export function trackGap(handleStart, thickness, length) {
  return {activeEnd: Math.max(0, handleStart - TRACK_GAP), inactiveStart: Math.min(length, handleStart + thickness + TRACK_GAP)};
}
