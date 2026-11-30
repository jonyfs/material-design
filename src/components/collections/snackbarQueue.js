/**
 * The queue behind SnackbarHost, free of React so it can be unit tested.
 * M3: ONE snackbar is visible at a time. Here that means:
 *   - the first message shows at once;
 *   - a later message with a HIGHER priority replaces the visible one (an error is not made to wait behind a
 *     "saved" confirmation, and the confirmation is dropped, it no longer describes the screen);
 *   - an equal or lower priority waits, ordered by priority (high first) and then by arrival;
 *   - a message with the id of one already visible or waiting updates it in place (no duplicates);
 *   - when the visible one goes away the best waiting one is shown.
 */

/** Priority by tone: error before warning before info before success. */
export const TONE_PRIORITY = {error: 3, warning: 2, info: 1, success: 0};

/** The numeric priority of a message: an explicit number wins, else its tone, else `info`. */
export function priorityOf({priority, tone} = {}) {
  if (typeof priority === 'number' && Number.isFinite(priority)) return priority;
  return TONE_PRIORITY[tone] ?? TONE_PRIORITY.info;
}

export const emptyQueue = {current: null, queue: [], shown: 0};

const show = (state, item) => ({...state, current: item, shown: state.shown + 1});
const next = (state, queue) => {
  const [head, ...rest] = queue;
  return head ? {...state, current: head, queue: rest, shown: state.shown + 1} : {...state, current: null, queue: []};
};

/** Insert keeping priority order (high first) and arrival order among equals. */
function insert(queue, item) {
  const i = queue.findIndex((q) => q.priority < item.priority);
  return i < 0 ? [...queue, item] : [...queue.slice(0, i), item, ...queue.slice(i)];
}

/**
 * @param {{current: any, queue: any[], shown: number}} state
 * @param {{type: 'enqueue', item: any} | {type: 'dismiss', id?: string} | {type: 'dropScope', scope: string} | {type: 'clear'}} action
 */
export function snackbarReducer(state, action) {
  switch (action.type) {
    case 'enqueue': {
      const item = {...action.item, priority: priorityOf(action.item)};
      if (state.current && state.current.id === item.id) {
        /* Same id as the visible one: update the content and restart its timer (`shown` changes). */
        return {...state, current: item, shown: state.shown + 1};
      }
      const queued = state.queue.findIndex((q) => q.id === item.id);
      if (queued >= 0) {
        const rest = state.queue.filter((q) => q.id !== item.id);
        return {...state, queue: insert(rest, item)};
      }
      if (!state.current) return show(state, item);
      if (item.priority > state.current.priority) return show(state, item);
      return {...state, queue: insert(state.queue, item)};
    }
    case 'dismiss': {
      if (!state.current) return state;
      if (action.id === undefined || action.id === state.current.id) return next(state, state.queue);
      return {...state, queue: state.queue.filter((q) => q.id !== action.id)};
    }
    case 'dropScope': {
      const queue = state.queue.filter((q) => q.scope !== action.scope);
      if (state.current && state.current.scope === action.scope) return next(state, queue);
      return queue.length === state.queue.length ? state : {...state, queue};
    }
    case 'clear':
      return state.current || state.queue.length ? {...state, current: null, queue: []} : state;
    default:
      return state;
  }
}
