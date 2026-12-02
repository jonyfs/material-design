// Barber session state: check-in and no-show decided in this session only. The dataset is never mutated; the
// engine's memos assume immutability, so an action is an override keyed by appointment id, plus an undo stack.
const model = require('../model');

const TARGET = {checkIn: 'in_service', noShow: 'no_show'};

function initial() {
  return {overrides: {}, undo: []};
}

/** Applies an action. Returns the same object when the engine forbids the transition. */
function apply(state, action) {
  const to = TARGET[action.type];
  if (!to || !model.canTransition(action.from, to)) return state;
  const prev = Object.prototype.hasOwnProperty.call(state.overrides, action.id) ? state.overrides[action.id] : undefined;
  return {
    overrides: {...state.overrides, [action.id]: to},
    undo: [...state.undo, {id: action.id, prev}],
  };
}

/** Reverts the last action. Returns the same object when there is nothing to undo. */
function undo(state) {
  if (state.undo.length === 0) return state;
  const last = state.undo[state.undo.length - 1];
  const overrides = {...state.overrides};
  if (last.prev === undefined) delete overrides[last.id];
  else overrides[last.id] = last.prev;
  return {overrides, undo: state.undo.slice(0, -1)};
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

module.exports = {initial, apply, undo, statusOf, timeline, actionFor};
