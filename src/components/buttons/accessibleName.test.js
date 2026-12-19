import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {missingName} from './accessibleName.js';

/* #300 N1 / #294 N2: Button and ToggleButton warned about a missing accessible name from the render body, and
   an empty-string child counted as a name. */

test('no label, no aria-label and no children is a missing name', () => {
  assert.equal(missingName({}), true);
  assert.equal(missingName({children: null}), true);
  assert.equal(missingName({children: false}), true);
});

test('an empty or blank string is not a name, wherever it comes from', () => {
  assert.equal(missingName({children: ''}), true);
  assert.equal(missingName({children: '   '}), true);
  assert.equal(missingName({children: ['', null, false]}), true);
  assert.equal(missingName({label: ''}), true);
  assert.equal(missingName({ariaLabel: ''}), true);
});

test('a label, an aria-label or real children are a name', () => {
  assert.equal(missingName({label: 'Add'}), false);
  assert.equal(missingName({ariaLabel: 'Add item'}), false);
  assert.equal(missingName({children: 'Save'}), false);
  assert.equal(missingName({children: 0}), false);
  assert.equal(missingName({children: ['', 'Save']}), false);
  assert.equal(missingName({children: {type: 'span', props: {}}}), false, 'an element child may carry text');
});

/* The warning is a side effect, so it belongs in an effect: a render React discards, or StrictMode's second
   render, must not print it. Each component's warn call sits inside a React.useEffect body. */
function effectBodies(src) {
  const bodies = [];
  for (let i = src.indexOf('React.useEffect('); i !== -1; i = src.indexOf('React.useEffect(', i + 1)) {
    bodies.push(src.slice(i, src.indexOf('\n  }, [', i)));
  }
  return bodies;
}

for (const [file, tag] of [['./Button.tsx', 'Button:'], ['../expressive/ToggleButton.tsx', 'ToggleButton:']]) {
  test(`${file} warns from an effect, using missingName`, () => {
    const src = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.match(src, /missingName\(/);
    const warn = `console.warn('${tag}`;
    assert.equal(src.split(warn).length - 1, 1, 'one warn call');
    assert.ok(effectBodies(src).some((b) => b.includes(warn)), 'the warn call is inside React.useEffect');
  });
}
