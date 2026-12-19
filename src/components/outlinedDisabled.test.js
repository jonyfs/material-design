import test from 'node:test';
import assert from 'node:assert/strict';
import {outlineStyles} from './outlineTone.js';

/* #230 / #210: a disabled outlined Button or IconButton faded its whole root to 0.5. The content
   already sits at 0.38, so the label landed near 0.19 and the outline near 50% onSurface. M3 wants
   the outline at onSurface 12% and the content at onSurface 38%, each applied once. */
const tones = {onSurface: '#1D1B20', disabledContainer: 0.12};

test('an enabled outline is the skin border on the root, with no layer', () => {
  const o = outlineStyles({disabled: false, border: '#79747E', radius: 20, ...tones});
  assert.deepEqual(o.root, {borderWidth: 1, borderColor: '#79747E'});
  assert.equal(o.layer, null);
});

test('a disabled outline never fades the root', () => {
  const o = outlineStyles({disabled: true, border: '#79747E', radius: 20, ...tones});
  assert.equal('opacity' in o.root, false);
  assert.equal(o.root.borderWidth, 1, 'the root keeps its 1dp border box so the size does not change');
  assert.equal(o.root.borderColor, 'transparent');
});

test('a disabled outline is drawn in onSurface at 12% on a sibling layer over the border box', () => {
  const o = outlineStyles({disabled: true, border: '#79747E', radius: 20, ...tones});
  assert.deepEqual(o.layer, {
    position: 'absolute', top: -1, start: -1, end: -1, bottom: -1,
    borderWidth: 1, borderColor: '#1D1B20', borderRadius: 20, opacity: 0.12,
  });
});

test('the layer inset follows the border width, so the two cannot drift', () => {
  const o = outlineStyles({disabled: true, border: '#79747E', radius: 20, width: 2, ...tones});
  assert.equal(o.root.borderWidth, 2);
  assert.equal(o.layer.borderWidth, 2);
  for (const k of ['top', 'start', 'end', 'bottom']) assert.equal(o.layer[k], -2);
});

test('the width is returned so the touch target inset uses the same border width (#210)', () => {
  for (const disabled of [false, true]) {
    assert.equal(outlineStyles({disabled, border: '#79747E', radius: 20, ...tones}).width, 1);
    assert.equal(outlineStyles({disabled, border: '#79747E', radius: 20, width: 2, ...tones}).width, 2);
  }
});

/* What renders (root opacity 1, content 0.38, layer over the border box) is pinned by the
   OutlinedDisabled stories in Button.stories.tsx and IconButton.stories.tsx. */
