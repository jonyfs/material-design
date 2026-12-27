import test from 'node:test';
import assert from 'node:assert/strict';
import {nudgeValue, sliderActions, valueLabelText, labelOffset, trackGap} from './sliderValue.js';

test('nudgeValue moves by whole steps and stops at the ends', () => {
  assert.equal(nudgeValue(50, 1, 0, 100, 5), 55);
  assert.equal(nudgeValue(50, -1, 0, 100, 5), 45);
  assert.equal(nudgeValue(50, 10, 0, 100, 5), 100);
  assert.equal(nudgeValue(98, 1, 0, 100, 5), 100);
  assert.equal(nudgeValue(2, -1, 0, 100, 5), 0);
});

test('nudgeValue without a step moves one percent of the range', () => {
  assert.equal(nudgeValue(50, 1, 0, 200), 52);
  assert.equal(nudgeValue(0, -1, -10, 10), -0.2);
});

const action = (actionName) => ({nativeEvent: {actionName}});

test('sliderActions: increment and decrement reach the nudge path, once each', () => {
  const calls = [];
  const props = sliderActions(false, (d) => calls.push(d));
  assert.deepEqual(props.accessibilityActions, [{name: 'increment'}, {name: 'decrement'}]);
  props.onAccessibilityAction(action('increment'));
  props.onAccessibilityAction(action('decrement'));
  props.onAccessibilityAction(action('activate'));
  assert.deepEqual(calls, [1, -1]);
});

test('sliderActions: a slider is one accessibility element, and a disabled one offers no actions', () => {
  assert.equal(sliderActions(false, () => {}).accessible, true);
  assert.deepEqual(sliderActions(true, () => {}), {accessible: true});
});

test('valueLabelText: the spoken text wins, a stepped value keeps the decimals of its step, a continuous one is rounded', () => {
  assert.equal(valueLabelText({value: 50, min: 0, max: 100, valueText: 'Half volume'}), 'Half volume');
  assert.equal(valueLabelText({value: 3.5, min: 1, max: 6, step: 0.5}), '3.5');
  assert.equal(valueLabelText({value: 0.1 + 0.2, min: 0, max: 1, step: 0.1}), '0.3');
  assert.equal(valueLabelText({value: 41.23456, min: 0, max: 100}), '41');
  assert.equal(valueLabelText({value: 0.41234, min: 0, max: 1}), '0.41');
  assert.equal(valueLabelText({value: 0.0000002, min: 0, max: 1, step: 1e-7}), '0.0000002');
  assert.equal(valueLabelText({value: -0.2, min: -100, max: 100}), '0');
});

test('valueLabelText: formatValue wins over everything', () => {
  assert.equal(valueLabelText({value: 90, min: 0, max: 100, valueText: 'x', formatValue: (n) => n + ' s'}), '90 s');
});

test('labelOffset centres the label on the handle and keeps it inside the track', () => {
  assert.equal(labelOffset(100, 40, 200), 80);
  assert.equal(labelOffset(0, 40, 200), 0);
  assert.equal(labelOffset(200, 40, 200), 160);
  assert.equal(labelOffset(10, 60, 40), -10);
});

test('track gap: 6dp of room on both sides of the handle, never a negative segment', () => {
  assert.deepEqual(trackGap(98, 4, 200), {activeEnd: 92, inactiveStart: 108});
  assert.deepEqual(trackGap(0, 4, 200), {activeEnd: 0, inactiveStart: 10});
  assert.deepEqual(trackGap(198, 4, 200), {activeEnd: 192, inactiveStart: 200});
  assert.deepEqual(trackGap(0, 4, 0), {activeEnd: 0, inactiveStart: 0});
});
