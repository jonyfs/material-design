type Fiber = {return: Fiber | null; memoizedProps: Record<string, unknown> | null};

/**
 * Sends `name` ("increment", "decrement") to `el` the way VoiceOver or TalkBack does. react-native-web drops
 * `onAccessibilityAction`, so no DOM event reaches it: the handler is read from the React element that rendered `el`.
 * Throws when the element does not both list the action and handle it, or is not an accessibility element of its own
 * (`accessible`), because on device the gesture would then do nothing.
 */
export function screenReaderAction(el: HTMLElement, name: string) {
  const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  let node = key ? (el as unknown as Record<string, Fiber | null>)[key] ?? null : null;
  /* The host node's nearest component is its View; a few levels cover the View's own wrappers. */
  for (let i = 0; node && i < 4; i++, node = node.return) {
    const p = node.memoizedProps;
    const actions = p?.accessibilityActions as {name: string}[] | undefined;
    if (!p?.accessible || !actions?.some((a) => a.name === name)) continue;
    (p.onAccessibilityAction as (e: unknown) => void)({nativeEvent: {actionName: name}});
    return;
  }
  throw new Error(`screenReaderAction: the element offers no "${name}" action`);
}
