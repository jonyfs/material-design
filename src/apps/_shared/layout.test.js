const test = require('node:test');
const assert = require('node:assert');
const {appLayout, DEVICE_WIDTHS, deviceWidth} = require('./layout');

test('appLayout maps width to navigation pattern and detail mode', () => {
  assert.deepStrictEqual(appLayout(360), {sizeClass: 'compact', nav: 'bar', detail: 'push'});
  assert.deepStrictEqual(appLayout(599), {sizeClass: 'compact', nav: 'bar', detail: 'push'});
  assert.deepStrictEqual(appLayout(600), {sizeClass: 'medium', nav: 'rail', detail: 'push'});
  assert.deepStrictEqual(appLayout(839), {sizeClass: 'medium', nav: 'rail', detail: 'push'});
  assert.deepStrictEqual(appLayout(840), {sizeClass: 'expanded', nav: 'drawer', detail: 'pane'});
  assert.deepStrictEqual(appLayout(1280), {sizeClass: 'expanded', nav: 'drawer', detail: 'pane'});
});

test('device presets land in the matching size class', () => {
  assert.strictEqual(appLayout(DEVICE_WIDTHS.phone).sizeClass, 'compact');
  assert.strictEqual(appLayout(DEVICE_WIDTHS.tablet).sizeClass, 'medium');
  assert.strictEqual(appLayout(DEVICE_WIDTHS.desktop).sizeClass, 'expanded');
  assert.strictEqual(deviceWidth('desktop'), 1280);
  assert.strictEqual(deviceWidth('auto'), undefined);
});

test('scrubPer raises the readings per block until every block is at least 48dp wide', () => {
  const {scrubPer} = require('./layout');
  // 24 hourly readings two per block on a 360dp phone: 12 blocks of 30dp; three per block gives 8 of 45dp, four gives 6 of 60dp.
  assert.strictEqual(scrubPer(24, 2, 360), 4);
  assert.ok(360 / Math.ceil(24 / scrubPer(24, 2, 360)) >= 48);
  // Wide enough already: the caller's choice stands.
  assert.strictEqual(scrubPer(24, 2, 1200), 2);
  assert.strictEqual(scrubPer(7, 1, 336), 1);
  // One reading per block is the floor of a wide strip, not zero.
  assert.strictEqual(scrubPer(3, 0, 1200), 1);
  // Narrower than one target: one block holds every reading.
  assert.strictEqual(scrubPer(30, 1, 40), 30);
  // Not measured yet (0) keeps the caller's value, so the first frame matches the old layout.
  assert.strictEqual(scrubPer(30, 1, 0), 1);
  // A custom minimum.
  assert.strictEqual(scrubPer(10, 1, 100, 25), 3);
});
