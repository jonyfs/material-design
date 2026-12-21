type Fiber = {memoizedProps?: {onAccessibilityEscape?: () => void} | null; return: Fiber | null};

/**
 * VoiceOver's escape gesture on `el`: calls the `onAccessibilityEscape` the component gave the native view. The browser
 * has no such event and react-native-web drops the prop, so it is read from the React element that rendered `el`.
 * Returns whether the surface has one.
 */
export function accessibilityEscape(el: Element): boolean {
  const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  let fiber = key ? (el as unknown as Record<string, Fiber>)[key]! : null;
  /* Up through the wrappers of this one view (Animated.View, View), and no further than the next DOM element. */
  for (let first = true; fiber && (first || typeof (fiber as {type?: unknown}).type !== 'string'); fiber = fiber.return, first = false) {
    const escape = fiber.memoizedProps?.onAccessibilityEscape;
    if (escape) {
      escape();
      return true;
    }
  }
  return false;
}
