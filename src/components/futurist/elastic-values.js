/**
 * Returns `ref.current`, building it with `make()` only the first time. `useRef(new Animated.Value(1))`
 * would build (and throw away) a fresh value on every render.
 *
 * @template T
 * @param {{current: T | null}} ref
 * @param {() => T} make
 * @returns {T}
 */
export function lazyValue(ref, make) {
  if (ref.current === null) ref.current = make();
  return ref.current;
}

/**
 * One value per child key, in the order of `keys`. A value follows its child when rows reorder, a new
 * key gets a fresh value from `make()`, and keys no longer present are dropped from `store`.
 *
 * @template T
 * @param {Map<string, T>} store
 * @param {readonly string[]} keys
 * @param {() => T} make
 * @returns {T[]}
 */
export function valuesByKey(store, keys, make) {
  const out = keys.map((k) => {
    let v = store.get(k);
    if (v === undefined) {
      v = make();
      store.set(k, v);
    }
    return v;
  });
  const live = new Set(keys);
  for (const k of [...store.keys()]) if (!live.has(k)) store.delete(k);
  return out;
}

/**
 * True when a child element is disabled by any of the props React Native and the web use for it, so a
 * native touch on it springs nothing (the web path checks the DOM with isDisabledTarget instead).
 *
 * @param {unknown} child
 * @returns {boolean}
 */
export function childDisabled(child) {
  if (!child || typeof child !== 'object' || !('props' in child)) return false;
  const p = /** @type {{props?: Record<string, any>}} */ (child).props ?? {};
  return p.disabled === true || p.accessibilityState?.disabled === true
    || p['aria-disabled'] === true || p['aria-disabled'] === 'true';
}

/**
 * The keys as given, with a repeat suffixed `#1`, `#2`... Duplicate child keys would otherwise share one
 * value and collide as React keys of the wrapping views.
 *
 * @param {readonly string[]} keys
 * @returns {string[]}
 */
export function uniqueKeys(keys) {
  const seen = new Map();
  return keys.map((k) => {
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    return n === 0 ? k : `${k}#${n}`;
  });
}
