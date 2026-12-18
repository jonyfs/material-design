import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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

for (const file of ['./Button.tsx', './IconButton.tsx']) {
  const src = readFileSync(new URL(file, import.meta.url), 'utf8');
  test(`${file} has no root fade and uses the shared outline tones`, () => {
    assert.doesNotMatch(src, /opacity: disabled \? 0\.5/);
    assert.match(src, /outlineStyles\(\{disabled, border: skin\.border, radius, onSurface: colors\.onSurface, disabledContainer: state\.disabledContainer\}\)/);
    assert.match(src, /opacity: disabled \? state\.disabledContent : 1/);
  });
}
