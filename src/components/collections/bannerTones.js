import {compositeOver, contrastRatio, parseColor} from '../stateLayer-core.js';
import {state} from '../../theme/tokens.js';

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
 * How a text button's label reads while pressed: the button lays the label's colour over the container, under the label.
 * Focus draws the same layer and hover a lighter one, so a colour that passes here passes in every state.
 * @param {string} label
 * @param {string} container
 */
function pressedContrast(label, container) {
  const [r, g, b] = parseColor(label);
  return contrastRatio(label, compositeOver([r, g, b, state.pressed], container));
}

/**
 * The colours of one tone. `layer` is the state layer of the actions: the label's colour, as M3 draws it, except where
 * that would drop the label under 4.5:1 (some generated variants, where neither label colour has the headroom); there it
 * is black or white, whichever moves the container away from the label. The action label is one of two colours, judged under the pressed layer. A tinted container
 * takes its own on-colour, since `primary` is not paired with it; `info` sits on a surface, so it takes `primary`. Where
 * the first choice is under 4.5:1 the other one is used if it reads, and the better of the two if neither does.
 * @param {BannerTone} tone
 * @param {Colors} colors
 */
export function bannerColors(tone, colors) {
  const [containerRole, wordsRole, iconRole] = ROLES[tone];
  const container = colors[containerRole], words = colors[wordsRole], icon = colors[iconRole];
  const [first, second] = tone === 'info' ? [colors.primary, words] : [words, colors.primary];
  const one = pressedContrast(first, container), two = pressedContrast(second, container);
  const action = one >= TEXT || (two < TEXT && one >= two) ? first : second;
  const awayFrom = (label) => {
    const ratio = (c) => {
      const [r, g, b] = parseColor(c);
      return contrastRatio(label, compositeOver([r, g, b, state.pressed], container));
    };
    return ratio('#000000') > ratio('#ffffff') ? '#000000' : '#ffffff';
  };
  const layer = pressedContrast(action, container) < TEXT ? awayFrom(action) : action;
  return {container, words, icon, action, layer};
}
