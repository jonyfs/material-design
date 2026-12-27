/* Tiny external store (no dependency). Pair with React's useSyncExternalStore. */

function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  return {
    getState: () => state,
    /** Partial object or updater. Shallow-equal results keep the same reference and do not notify. */
    setState(patch) {
      const part = typeof patch === 'function' ? patch(state) : patch;
      const next = {...state, ...part};
      if (Object.keys(next).every((k) => Object.is(next[k], state[k]))) return;
      state = next;
      listeners.forEach((l) => l());
    },
    subscribe(l) {
      listeners.add(l);
      return () => { listeners.delete(l); };
    },
    reset() {
      state = initial;
      listeners.forEach((l) => l());
    },
  };
}

export {createStore};
export default {createStore};
