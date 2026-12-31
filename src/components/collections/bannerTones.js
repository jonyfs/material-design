import {contrastRatio} from '../stateLayer-core.js';

/** What `Banner` draws in each tone. No React here, so the contrast tests read the same colours under Node. */

/** @typedef {'info'|'success'|'warning'|'error'} BannerTone */
/** @typedef {typeof import('../../theme/tokens.js').palette.light} Colors */

/** What small text needs (WCAG 1.4.3). */
const TEXT = 4.5;

/** Container, words and icon of each tone. No `warning` or `success` role exists in M3, so they borrow tertiary and secondary. */
const ROLES = /** @type {const} */ ({
  info: ['surfaceContainerHigh', 'onSurface', 'primary'],
  success: ['secondaryContainer', 'onSecondaryContainer', 'onSecondaryContainer'],
  warning: ['tertiaryContainer', 'onTertiaryContainer', 'onTertiaryContainer'],
  error: ['errorContainer', 'onErrorContainer', 'onErrorContainer'],
});

/**
 * The colours of one tone. A tinted container takes its own on-colour for the action labels: `primary` is not paired with
 * it. `info` sits on a surface, so its actions keep `primary` wherever small text can be read in it, and take the text
 * colour in the themes where it cannot.
 * @param {BannerTone} tone
 * @param {Colors} colors
 */
export function bannerColors(tone, colors) {
  const [containerRole, wordsRole, iconRole] = ROLES[tone];
  const container = colors[containerRole], words = colors[wordsRole], icon = colors[iconRole];
  const action = tone === 'info' && contrastRatio(icon, container) >= TEXT ? icon : words;
  return {container, words, icon, action};
}
