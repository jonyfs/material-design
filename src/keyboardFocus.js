/**
 * Focus events bubble in React Native: a control focused inside a pressable reaches the pressable's `onFocus` too.
 * Only the host's own event counts. Two ends that cannot be compared (no target, or a tag against an instance) count as own.
 */
export function isOwnFocusEvent(e) {
  const {target, currentTarget} = e ?? {};
  return target == null || currentTarget == null || typeof target !== typeof currentTarget || target === currentTarget;
}
