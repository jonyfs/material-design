/**
 * react-native-web's Pressable activates a focused node on Enter, and on Space only when its role is
 * "button". Checkbox, Radio and the SegmentedButton segments carry role checkbox/radio (the ARIA pattern
 * for them says Space toggles), so on the web Space did nothing. This returns an `onKeyDown` handler
 * that activates on Space only. Enter stays with Pressable, so handling it here would fire twice.
 * Held Space (auto-repeat) is ignored, and preventDefault stops the page scrolling.
 * @param {() => void} activate
 */
export function spaceKeyHandler(activate) {
  return (e) => {
    if (!e || e.key !== ' ' || e.repeat) return;
    if (typeof e.preventDefault === 'function') e.preventDefault();
    activate();
  };
}

/**
 * For an item whose press closes its surface and moves focus, such as a menu item: Space acts when it is released,
 * like a native button, so a held key cannot go on to press whatever takes focus next. `held` is a ref shared by
 * the items and `id` this one's, so a release counts only where the press began.
 * @param {() => void} activate
 * @param {{current: string | null}} held
 * @param {string} id
 */
export function spaceReleaseHandlers(activate, held, id) {
  return {
    onKeyDown: (e) => {
      if (e.key !== ' ') return;
      e.preventDefault(); // the page must not scroll
      if (!e.repeat) held.current = id;
    },
    onKeyUp: (e) => {
      if (e.key !== ' ' || held.current !== id) return;
      e.preventDefault();
      held.current = null;
      activate();
    },
  };
}
