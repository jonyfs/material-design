import test from 'node:test';
import assert from 'node:assert/strict';
import {imageSource, imageA11y, imageUnnamed} from './imageCore.js';

test('imageSource: a URL, a data URI and a bundled asset are sources', () => {
  assert.deepEqual(imageSource('https://example.com/a.png'), {uri: 'https://example.com/a.png'});
  assert.deepEqual(imageSource('data:image/png;base64,AAAA'), {uri: 'data:image/png;base64,AAAA'});
  assert.equal(imageSource(7), 7);
});

/* With Expo on the web, `require()` of a bundled picture is an object, not a number. */
test('imageSource: an asset object with a string uri is a source', () => {
  assert.deepEqual(imageSource({uri: '/assets/a.png', width: 160, height: 90}), {uri: '/assets/a.png'});
  for (const src of [{uri: ''}, {uri: '  '}, {uri: 7}, {}]) assert.equal(imageSource(src), null);
});

/* A missing source may never fire an event, which would leave the placeholder up for good. */
test('imageSource: nothing, an empty string and blank text are no source', () => {
  for (const src of [undefined, null, '', '   ']) assert.equal(imageSource(src), null);
});

test('imageA11y: a label makes one named image', () => {
  assert.deepEqual(imageA11y('A red bicycle', false), {accessible: true, accessibilityRole: 'image', accessibilityLabel: 'A red bicycle'});
});

test('imageA11y: decorative hides the image on the web, iOS and Android, whatever the label', () => {
  const hidden = {'aria-hidden': true, accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants'};
  assert.deepEqual(imageA11y(undefined, true), hidden);
  assert.deepEqual(imageA11y('ignored', true), hidden);
});

test('imageUnnamed: only a picture with no name that is not decorative', () => {
  for (const label of [undefined, '', '   ']) assert.equal(imageUnnamed(label, false), true);
  assert.equal(imageUnnamed('A red bicycle', false), false);
  assert.equal(imageUnnamed(undefined, true), false);
});
