/**
 * react-native-web activates a Pressable on Enter but not on Space, while the WAI-ARIA switch and radio
 * patterns require Space. This returns an `onKeyDown` that presses on Space only, so Enter is not
 * handled twice. Web-only: on device there is no keyboard event and the prop is ignored.
 */
export const activateOnSpace = (press) => (e) => {
  if (e && e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault?.(); press(); }
};
