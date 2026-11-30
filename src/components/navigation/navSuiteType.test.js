import test from 'node:test';
import assert from 'node:assert/strict';
import {widthClass, heightClass, navigationSuiteType} from './navSuiteType.js';

test('width classes use the Material breakpoints 600 and 840', () => {
  assert.equal(widthClass(0), 'compact');
  assert.equal(widthClass(599.9), 'compact');
  assert.equal(widthClass(600), 'medium');
  assert.equal(widthClass(839), 'medium');
  assert.equal(widthClass(840), 'expanded');
  assert.equal(widthClass(2000), 'expanded');
});

test('height classes use 480 and 900', () => {
  assert.equal(heightClass(479), 'compact');
  assert.equal(heightClass(480), 'medium');
  assert.equal(heightClass(899), 'medium');
  assert.equal(heightClass(900), 'expanded');
});

test('default: bar when the width or the height is compact, rail otherwise', () => {
  assert.equal(navigationSuiteType(390, 844), 'bar');
  assert.equal(navigationSuiteType(700, 900), 'rail');
  assert.equal(navigationSuiteType(1200, 800), 'rail');
  assert.equal(navigationSuiteType(900, 400), 'bar'); // landscape phone: compact height
});

test('opt-in drawer at expanded width, unless the height is compact', () => {
  assert.equal(navigationSuiteType(1200, 800, {drawerWhenExpanded: true}), 'drawer');
  assert.equal(navigationSuiteType(700, 800, {drawerWhenExpanded: true}), 'rail');
  assert.equal(navigationSuiteType(1200, 400, {drawerWhenExpanded: true}), 'bar');
});

test('invalid sizes fall back to the compact bar', () => {
  assert.equal(navigationSuiteType(NaN, NaN), 'bar');
  assert.equal(navigationSuiteType(undefined, 800), 'bar');
});
