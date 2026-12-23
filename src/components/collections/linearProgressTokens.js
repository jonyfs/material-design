/**
 * Lowest opacity of the centred segment LinearProgress fades for an indeterminate bar under reduced motion
 * (`primary` over the `secondaryContainer` track). Kept in a plain module so a unit test can measure the
 * blended colour against the track in every shipped scheme. 0.8 is already under 3:1 in citron light.
 */
export const REDUCED_PULSE_FLOOR = 0.85;
