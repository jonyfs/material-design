import {Fragment} from 'react';

/**
 * Screen-reader calls that differ by platform, with the platform and the APIs passed in so they are unit tested off device.
 * Components call them with `Platform.OS`, `AccessibilityInfo` and `findNodeHandle` from `src/rn`.
 */

/** iOS has no live regions (`accessibilityLiveRegion` is Android and web only), so a changed status is spoken through
 *  AccessibilityInfo there. Web and Android keep their live region; announcing as well would say it twice. */
export function announce(os, text, info) {
  if (os !== 'ios' || !text) return false;
  info.announceForAccessibility(text);
  return true;
}

/**
 * Decides which texts to speak, given the text of each render. Each change is spoken once, and a text that was cleared
 * is spoken again when it returns. The first text is part of the screen being read, so it stays silent unless `onMount`
 * is set, for a component whose appearance is the news (a snackbar mounted open).
 */
export function createAnnouncer(onMount = false) {
  let last = onMount ? '' : undefined;
  return (os, text, info) => {
    const speak = last !== undefined && text !== last;
    last = text;
    if (speak) announce(os, text, info);
  };
}

/** The text of a React node, or '' when any part of it is not certain. Strings, numbers, arrays and fragments are read, and
 *  the children of the `textTypes` components. Any other element renders what only it knows, so nothing is returned
 *  rather than a sentence with a hole in it. */
export function textOf(node, textTypes = []) {
  const read = (n) => {
    if (n == null || typeof n === 'boolean') return '';
    if (typeof n === 'string' || typeof n === 'number') return String(n);
    if (Array.isArray(n)) {
      const parts = n.map(read);
      return parts.includes(null) ? null : parts.join('');
    }
    if (n.type === Fragment || textTypes.includes(n.type)) return read(n.props.children);
    return null;
  };
  return read(node) ?? '';
}

/** `focus()` moves DOM focus on the web but not the screen reader's cursor on device: there it takes
 *  `AccessibilityInfo.setAccessibilityFocus` on the node's handle. */
export function moveFocus(os, node, {findNodeHandle, setAccessibilityFocus}) {
  if (!node) return;
  if (os === 'web') {
    node.focus?.();
    return;
  }
  const tag = findNodeHandle(node);
  if (tag) setAccessibilityFocus(tag);
}
