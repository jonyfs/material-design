/* Stable selector snapshots for useSyncExternalStore, free of React so node:test can cover them. */

function shallowEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && Object.is(a[k], b[k]));
}

/**
 * getSnapshot for useSyncExternalStore: runs the selector, and returns the previous result while the new
 * one is shallow-equal to it. A selector that builds a fresh object or array each call is therefore safe.
 */
function makeSnapshotGetter(store, selector, isEqual = shallowEqual) {
  let has = false;
  let prev;
  return () => {
    const next = selector(store.getState());
    if (has && isEqual(prev, next)) return prev;
    has = true;
    prev = next;
    return next;
  };
}

export {shallowEqual, makeSnapshotGetter};
export default {shallowEqual, makeSnapshotGetter};
