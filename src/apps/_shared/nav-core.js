/* Navigation state: one route stack per section, so switching sections keeps each one's place. */

/** @param {string[]} sections */
function initNav(sections) {
  if (!Array.isArray(sections) || sections.length === 0) throw new Error('initNav needs at least one section id.');
  const dup = sections.find((id, i) => sections.indexOf(id) !== i);
  if (dup !== undefined) throw new Error(`initNav: duplicate section id "${dup}".`);
  const stacks = {};
  sections.forEach((id) => { stacks[id] = []; });
  return {section: sections[0], stacks};
}

function currentRoute(state) {
  const st = state.stacks[state.section];
  return st.length ? st[st.length - 1] : null;
}

function canGoBack(state) {
  return state.stacks[state.section].length > 0;
}

function withStack(state, stack) {
  return {...state, stacks: {...state.stacks, [state.section]: stack}};
}

/**
 * Actions: select {section} | push {route} | replace {route} | back | reset.
 * A route is {screen, params?}. Selecting the active section resets its stack (tab re-tap).
 */
function navReducer(state, action) {
  const st = state.stacks[state.section];
  switch (action.type) {
    case 'select':
      if (!(action.section in state.stacks)) return state;
      if (action.section === state.section) return st.length ? withStack(state, []) : state;
      return {...state, section: action.section};
    case 'push':
      return withStack(state, [...st, action.route]);
    case 'replace':
      return withStack(state, st.length ? [...st.slice(0, -1), action.route] : [action.route]);
    case 'back':
      return st.length ? withStack(state, st.slice(0, -1)) : state;
    case 'reset':
      return st.length ? withStack(state, []) : state;
    default:
      return state;
  }
}

/* Route params are plain data: compared by value, so an app may build a new route object on every render. */
function sameValue(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a === 'function') return typeof b === 'function';
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (a instanceof Date) return b instanceof Date && Object.is(a.getTime(), b.getTime());
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => k in b && sameValue(a[k], b[k]));
}

const samePlace = (a, b) => (a && b ? a.screen === b.screen && sameValue(a.params, b.params) : !a === !b);
const sameRoute = (a, b) => samePlace(a, b) && (!a || a.title === b.title);

/**
 * The state with what the app controls laid over it. `ids` are the sections on screen now; `section` and `route` are the
 * controlled values (undefined when the shell keeps them, a null route for the section root). `state.pending` is the stack
 * the shell's last move asked a controlling app for, taken once the app's route is its top; it outlives the `null` of a
 * change to its section, which an app may set before the route, until that section is left. `arriving` marks a move to
 * another section that the shell keeps itself, where `state` already holds the new one. An unknown section shows the
 * first one as the shell keeps it, without the route. Returns `state` itself when nothing differs.
 */
function syncNav(state, {ids, section, route}) {
  let next = state;
  const added = ids.filter((id) => !next.stacks[id]);
  if (added.length) next = {...next, stacks: {...next.stacks, ...Object.fromEntries(added.map((id) => [id, []]))}};
  const wanted = section === undefined ? next.section : section;
  const shown = ids.includes(wanted) ? wanted : ids[0];
  if (shown !== next.section) next = {...next, section: shown};
  /* Shown at its root and left again: the app is done with that move. */
  if (next.pending?.early && next.pending.section !== next.section) next = {...next, pending: undefined};
  if (route === undefined || (section !== undefined && !ids.includes(section))) return next;
  const st = next.stacks[next.section];
  const top = currentRoute(next);
  const asked = next.pending && next.pending.section === next.section ? next.pending.stack : undefined;
  const askedTop = asked ? asked[asked.length - 1] || null : undefined;
  let stack;
  /* Exact first: two entries may show alike, so the move shows even when the route on screen stays. */
  if (asked && sameRoute(askedTop, route)) stack = asked;
  else if (sameRoute(top, route)) return next;
  else if (!route) stack = [];
  /* The app took the move and named the screen its own way. */
  else if (asked && samePlace(askedTop, route)) stack = [...asked.slice(0, -1), route];
  else {
    const exact = st.map((r) => sameRoute(r, route)).lastIndexOf(true);
    const at = exact >= 0 ? exact : samePlace(top, route) ? st.length - 1 : st.map((r) => samePlace(r, route)).lastIndexOf(true);
    stack = at < 0 ? [...st, route] : [...st.slice(0, at), route];
  }
  /* A section just gone to shows its root ahead of the detail asked for: that is not yet the answer. */
  const early = !route && (next.section !== state.section || !!next.pending?.arriving) && !!askedTop;
  return {...withStack(next, stack), pending: early ? {...next.pending, early: true} : undefined};
}

export {initNav, navReducer, currentRoute, canGoBack, sameRoute, syncNav};
export default {initNav, navReducer, currentRoute, canGoBack, sameRoute, syncNav};
