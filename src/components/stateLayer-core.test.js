import test from 'node:test';
import assert from 'node:assert/strict';
import {stateLayerOpacity, createModality} from './stateLayer-core.js';

const state = {hover: 0.08, focus: 0.1, pressed: 0.1, dragged: 0.16};

test('native: pressed is the pressed token, hovered and focused never draw a layer', () => {
  assert.equal(stateLayerOpacity(state, {pressed: true}, {isWeb: false}), state.pressed);
  assert.equal(stateLayerOpacity(state, {pressed: false, hovered: true}, {isWeb: false}), 0);
  assert.equal(stateLayerOpacity(state, {pressed: false, focused: true}, {isWeb: false, keyboard: true}), 0);
  assert.equal(stateLayerOpacity(state, {pressed: false}, {isWeb: false}), 0);
});

test('web: pressed beats focus beats hover, and focus needs keyboard modality', () => {
  const web = {isWeb: true, keyboard: true};
  assert.equal(stateLayerOpacity(state, {pressed: true, focused: true, hovered: true}, web), state.pressed);
  assert.equal(stateLayerOpacity(state, {pressed: false, focused: true, hovered: true}, web), state.focus);
  assert.equal(stateLayerOpacity(state, {pressed: false, hovered: true}, web), state.hover);
  assert.equal(stateLayerOpacity(state, {pressed: false, focused: true}, {isWeb: true, keyboard: false}), 0);
  /* mouse focus while the pointer is still over the item falls back to hover */
  assert.equal(stateLayerOpacity(state, {pressed: false, focused: true, hovered: true}, {isWeb: true, keyboard: false}), state.hover);
});

test('modality: starts keyboard, a pointer press switches to pointer, a real key switches back', () => {
  const m = createModality();
  assert.equal(m.keyboard, true);
  m.pointerDown();
  assert.equal(m.keyboard, false);
  m.keyDown({key: 'Meta', metaKey: true});
  assert.equal(m.keyboard, false);
  m.keyDown({key: 'c', ctrlKey: true});
  assert.equal(m.keyboard, false);
  m.keyDown({key: 'Tab'});
  assert.equal(m.keyboard, true);
});
