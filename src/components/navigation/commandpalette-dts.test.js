import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* The public types under docs/ are written by hand: a prop added to the component and not to them is invisible to
   anyone who copies the documented contract. Every interface the component exports must list the same members in
   CommandPalette.d.ts and in the concatenated index.d.ts. */
const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');
const src = read('./CommandPalette.tsx');
const own = read('../../../docs/components/CommandPalette/CommandPalette.d.ts');
const index = read('../../../docs/components/index.d.ts');

const members = (text, name) => {
  const m = new RegExp('export interface ' + name + '\\s*\\{([\\s\\S]*?)\\n?\\}\\s*(?:\\n|$)').exec(text);
  assert.ok(m, name + ' is declared');
  const body = m[1].replace(/\/\*[\s\S]*?\*\//g, ' ');
  return [...body.matchAll(/(?:^|[;{\n])\s*([A-Za-z_]\w*)\??\s*:/g)].map((x) => x[1]).sort();
};

for (const name of ['Command', 'CommandPaletteProps', 'CommandPaletteLabels']) {
  test(`${name}: docs CommandPalette.d.ts and index.d.ts declare every member the component has`, () => {
    const want = members(src, name);
    assert.ok(want.length > 0);
    assert.deepEqual(members(own, name), want);
    assert.deepEqual(members(index, name), want);
  });
}
