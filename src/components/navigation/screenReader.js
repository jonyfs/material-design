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
