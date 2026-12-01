/**
 * Font-scale policy. Text follows the system size everywhere (`allowFontScaling` stays on). Dense controls,
 * where a row is a fixed number of dp wide and a pill or cell is the whole affordance (Chip, SearchBar,
 * OTPInput), stop growing at 2x: that is the 200% that WCAG 1.4.4 asks for, and past it a 56dp pill or a
 * six-cell code stops fitting a phone. Their boxes use `minHeight`, so up to the cap the text never clips.
 * See docs/font-scale.md.
 */
export const DENSE_MAX_FONT_SCALE = 2;

/** Spread onto the `Text` or `TextInput` of a dense control. */
export const denseFontScale = Object.freeze({allowFontScaling: true, maxFontSizeMultiplier: DENSE_MAX_FONT_SCALE});
