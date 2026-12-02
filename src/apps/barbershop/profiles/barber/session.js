// Barber session state: check-in, no-show, walk-ins and queue marks decided in this session only. The dataset is never
// mutated; the engine's memos assume immutability, so an action is an override keyed by appointment id, a walk-in row, or
// a queue mark, plus one undo stack.
const model = require('../../features/engine/model');

const TARGET = {checkIn: 'in_service', noShow: 'no_show'};
const QUEUE_TARGET = {serve: 'served', leave: 'left'};
const NAME_MAX = 40;

function initial() {
  return {overrides: {}, undo: [], walkIns: [], queue: {}};
}

/** A walk-in name: trimmed, 1 to 40 characters, printable ASCII only. Returns null when it is not usable. */
function cleanName(raw) {
  if (typeof raw !== 'string') return null;
  const name = raw.trim();
  if (name.length === 0 || name.length > NAME_MAX) return null;
  if (!/^[\x20-\x7E]+$/.test(name)) return null;
  return name;
}

/** Applies an action. Returns the same object when the engine or the rules forbid it. */
function apply(state, action) {
  if (action.type === 'walkIn') {
    const name = cleanName(action.name);
    if (!name) return state;
    const id = `walk-${state.walkIns.length + 1}`;
    return {...state, walkIns: [...state.walkIns, {id, name}], undo: [...state.undo, {kind: 'walkIn', id}]};
  }
  if (QUEUE_TARGET[action.type]) {
    const known = state.walkIns.some((w) => w.id === action.id);
    if (!known || state.queue[action.id] !== undefined) return state;
    return {...state, queue: {...state.queue, [action.id]: QUEUE_TARGET[action.type]}, undo: [...state.undo, {kind: 'queue', id: action.id}]};
  }
  const to = TARGET[action.type];
  if (!to || !model.canTransition(action.from, to)) return state;
  const prev = Object.prototype.hasOwnProperty.call(state.overrides, action.id) ? state.overrides[action.id] : undefined;
  return {
    ...state,
    overrides: {...state.overrides, [action.id]: to},
    undo: [...state.undo, {id: action.id, prev}],
  };
}

/** Reverts the last action. Returns the same object when there is nothing to undo. */
function undo(state) {
  if (state.undo.length === 0) return state;
  const last = state.undo[state.undo.length - 1];
  const rest = state.undo.slice(0, -1);
  if (last.kind === 'walkIn') return {...state, walkIns: state.walkIns.filter((w) => w.id !== last.id), undo: rest};
  if (last.kind === 'queue') {
    const queue = {...state.queue};
    delete queue[last.id];
    return {...state, queue, undo: rest};
  }
  const overrides = {...state.overrides};
  if (last.prev === undefined) delete overrides[last.id];
  else overrides[last.id] = last.prev;
  return {...state, overrides, undo: rest};
}

/** Effective status of one engine appointment: the session override when there is one, else the engine status. */
function statusOf(state, appointment) {
  return Object.prototype.hasOwnProperty.call(state.overrides, appointment.id) ? state.overrides[appointment.id] : appointment.status;
}

/** Appointments sorted by start, each with its effective status. */
function timeline(appointments, state) {
  return appointments
    .map((a) => ({id: a.id, startMs: a.startMs, endMs: a.endMs, status: statusOf(state, a)}))
    .sort((x, y) => x.startMs - y.startMs);
}

/** The action for a button on a visit. `from` is the effective status (session override first), so the engine guard sees what the screen shows. */
function actionFor(appointment, state, type) {
  return {type, id: appointment.id, from: statusOf(state, appointment)};
}

module.exports = {initial, apply, undo, statusOf, timeline, actionFor, cleanName};
