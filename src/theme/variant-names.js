// @ts-check
/** Variant names and labels: plain data, so the default theme path can validate a `variant` without the engine. */

/** @typedef {'tonalSpot'|'neutral'|'vibrant'|'expressive'|'fidelity'|'content'|'monochrome'|'rainbow'|'fruitSalad'} Variant */
/** @typedef {'light'|'dark'} Mode */
/** @typedef {Record<string, string>} Roles */

/** @type {readonly Variant[]} */
export const VARIANTS = ['tonalSpot', 'neutral', 'vibrant', 'expressive', 'fidelity', 'content', 'monochrome', 'rainbow', 'fruitSalad'];

/** @type {Record<Variant, string>} */
export const VARIANT_LABELS = {
  tonalSpot: 'Tonal Spot',
  neutral: 'Neutral',
  vibrant: 'Vibrant',
  expressive: 'Expressive',
  fidelity: 'Fidelity',
  content: 'Content',
  monochrome: 'Monochrome',
  rainbow: 'Rainbow',
  fruitSalad: 'Fruit Salad',
};
