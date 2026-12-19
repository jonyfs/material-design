import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

/* #287: forms imported a helper from buttons (`outlineTone.js`). A form may render a Button or an IconButton, but a
   helper that two families share lives in `src/components/`, so neither family depends on the other's internals. */
test('forms import only components from buttons, never a buttons helper', () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const offenders = [];
  for (const f of readdirSync(here)) {
    if (!/\.(tsx?|jsx?)$/.test(f)) continue;
    for (const m of readFileSync(join(here, f), 'utf8').matchAll(/from\s+['"]\.\.\/buttons\/([^'"]+)['"]/g)) {
      if (!/^[A-Z]\w*$/.test(m[1])) offenders.push(`${f}: ../buttons/${m[1]}`);
    }
  }
  assert.deepEqual(offenders, []);
});
