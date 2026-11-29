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
