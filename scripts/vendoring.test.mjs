// Fast, static half of the vendoring contract (docs/vendoring.md). The strict type-check itself is
// `pnpm check:vendoring` (about ten seconds of CPU, so it is not part of `pnpm test`).
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, globSync, readFileSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const doc = read('docs/vendoring.md');
const pkg = JSON.parse(read('package.json'));

const SEAMS = ['src/rn.ts', 'src/a11y.ts', 'src/svg.ts', 'src/blur.tsx', 'src/webStyle.ts'];

test('every seam file the doc tells consumers to copy exists and is named in the doc', () => {
  for (const f of SEAMS) {
    assert.ok(existsSync(join(root, f)), `${f} is missing`);
    assert.ok(doc.includes(`\`${f.replace('src/', '')}\``), `docs/vendoring.md does not list ${f}`);
  }
});

test('peer dependency ranges in the doc match package.json', () => {
  for (const [name, range] of Object.entries(pkg.peerDependencies)) {
    assert.ok(doc.includes(`\`${name}\``) && doc.includes(`\`${range}\``), `doc must state ${name} ${range}`);
  }
});

test('the rn seam re-exports react-native and the five accessibility hooks', () => {
  const rn = read('src/rn.ts');
  assert.match(rn, /export \* from 'react-native'/);
  for (const h of ['prefersReducedMotion', 'useReducedMotion', 'useModalFocus', 'useParentBackground', 'useRovingFocus']) {
    assert.match(rn, new RegExp(`\\b${h}\\b`), `rn.ts must export ${h}`);
  }
});

test('components take platform values only from the seams (type-only react-native imports are allowed)', () => {
  const files = globSync('src/components/**/*.{ts,tsx,jsx,js}', {cwd: root}).filter((f) => !/\.(stories|test)\./.test(f));
  assert.ok(files.length > 50);
  const offenders = files.filter((f) => /^import(?!\s+type\b)[^;]*from\s+'(react-native|react-native-svg)'/m.test(read(f)));
  assert.deepEqual(offenders, []);
});

test('components import seams extensionless, so a copy compiles with or without allowImportingTsExtensions', () => {
  const files = globSync('src/components/**/*.{ts,tsx}', {cwd: root}).filter((f) => !/\.(stories|test)\./.test(f));
  const offenders = files.filter((f) => /from\s+'\.[^']*\.(ts|tsx)'/.test(read(f)));
  assert.deepEqual(offenders, []);
});
