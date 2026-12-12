// Front desk session: the barber session (check-in, no-show, walk-ins, queue) plus takings. A payment is an override keyed by
// the visit id, held in this session only; the dataset is never mutated. One undo stack covers all of it.
const barber = require('../barber/session');
const model = require('./frontDeskModel');

function initial() {
  return {...barber.initial(), payments: {}};
}

/** Applies an action. Returns the same object when the rules forbid it. */
function apply(state, action) {
  if (action.type === 'pay') {
    if (state.payments[action.id] !== undefined) return state;
    if (!model.linesValid(action.totalCents, action.lines)) return state;
    const payments = {...state.payments, [action.id]: {totalCents: action.totalCents, lines: action.lines}};
    return {...state, payments, undo: [...state.undo, {kind: 'payment', id: action.id}]};
  }
  return barber.apply(state, action);
}

/** Reverts the last action, whichever kind it was. */
function undo(state) {
  const last = state.undo[state.undo.length - 1];
  if (last && last.kind === 'payment') {
    const payments = {...state.payments};
    delete payments[last.id];
    return {...state, payments, undo: state.undo.slice(0, -1)};
  }
  return barber.undo(state);
}

module.exports = {...barber, initial, apply, undo};
