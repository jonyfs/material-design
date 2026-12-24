/**
 * Faintest opacity of an indicator that fades under reduced motion (`SoftPulse`): the lowest that keeps the
 * active part 3:1 against its track, or against the surface behind it, in every shipped scheme. 0.86 is
 * already under 3:1 in citron light. Kept in a plain module so pulseContrast.test.js can measure it.
 */
export const REDUCED_PULSE_FLOOR = 0.87;
