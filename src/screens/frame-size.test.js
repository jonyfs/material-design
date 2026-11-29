import test from 'node:test';
import assert from 'node:assert';
import {DEVICES, frameMode, fitScale, layoutClass, gridColumns, resolveDevice} from './frame-size.js';

test('frameMode: phones and short landscape windows are full-bleed', () => {
  assert.strictEqual(frameMode(320, 568), 'bleed');
  assert.strictEqual(frameMode(599, 900), 'bleed');
  assert.strictEqual(frameMode(844, 390), 'bleed');
  assert.strictEqual(frameMode(600, 479), 'bleed');
  assert.strictEqual(frameMode(768, 1024), 'framed');
  assert.strictEqual(frameMode(1280, 800), 'framed');
});

test('fitScale never scales up and fits both axes', () => {
  assert.strictEqual(fitScale(2000, 2000, 390, 844), 1);
  assert.strictEqual(fitScale(390, 844, 390, 844), 1);
  assert.strictEqual(fitScale(390, 422, 390, 844), 0.5);
  assert.strictEqual(fitScale(195, 2000, 390, 844), 0.5);
  assert.strictEqual(fitScale(0, 0, 390, 844), 0.1);
  assert.ok(fitScale(300, 300, 390, 844) * 844 <= 300);
});

test('layoutClass and gridColumns follow window size classes', () => {
  assert.strictEqual(layoutClass(390), 'compact');
  assert.strictEqual(layoutClass(768), 'medium');
  assert.strictEqual(layoutClass(1280), 'expanded');
  assert.strictEqual(gridColumns(360), 1);
  assert.strictEqual(gridColumns(600), 2);
  assert.strictEqual(gridColumns(1000), 3);
  assert.strictEqual(gridColumns(1600), 4);
});

test('resolveDevice maps names to presets and falls back to the compact phone', () => {
  assert.deepStrictEqual(resolveDevice('tabletLandscape'), DEVICES.tabletLandscape);
  assert.deepStrictEqual(resolveDevice('auto'), DEVICES.compact);
  assert.deepStrictEqual(resolveDevice('nope'), DEVICES.compact);
  assert.ok(DEVICES.tabletLandscape.width >= 840);
});
