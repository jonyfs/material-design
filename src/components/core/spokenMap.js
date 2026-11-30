/**
 * The props mapping behind SpokenText, free of React so it can be unit tested.
 *
 * Native has one reliable mechanism: the container is a single accessible element whose
 * `accessibilityLabel` is the spoken text, and the shown text inside it is hidden from the tree.
 * The web has no dependable equivalent for `aria-label` on a generic inline element (readers skip it),
 * so the web variant keeps the shown text but marks it `aria-hidden` and renders the spoken text in a
 * visually hidden node next to it. Both forms announce the spoken string exactly once.
 *
 * @param {string | undefined} spoken what assistive technology should say
 * @param {string} platform `Platform.OS`
 */
export function spokenProps(spoken, platform) {
  const text = typeof spoken === 'string' ? spoken : '';
  if (!text) return {container: {}, shown: {}, hiddenText: null};
  if (platform === 'web') {
    return {container: {}, shown: {'aria-hidden': true}, hiddenText: text};
  }
  return {
    container: {accessible: true, accessibilityLabel: text},
    shown: {accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants'},
    hiddenText: null,
  };
}

/** The clipped one-pixel box: it takes no room, so nothing shifts, and stays in the accessibility tree. */
export const VISUALLY_HIDDEN_STYLE = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  borderWidth: 0,
  overflow: 'hidden',
};
