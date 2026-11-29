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
