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

export {initNav, navReducer, currentRoute, canGoBack};
export default {initNav, navReducer, currentRoute, canGoBack};
