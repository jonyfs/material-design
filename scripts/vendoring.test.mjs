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

test('the clean-project fixture holds the seams, theme and sample components, with its own strict tsconfig and a ts-extensions variant', async () => {
  const {mkdtempSync, rmSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {buildCleanProject, VARIANTS} = await import('./vendoring-clean.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-test-'));
  try {
    buildCleanProject(dir);
    for (const f of SEAMS) assert.ok(existsSync(join(dir, f)), `${f} not copied`);
    assert.ok(existsSync(join(dir, 'src/theme/ThemeContext.jsx')));
    assert.ok(existsSync(join(dir, 'src/components/buttons/Button.tsx')));
    assert.ok(!existsSync(join(dir, 'tsconfig.json')), 'must not reuse the repo tsconfig');
    assert.deepEqual(VARIANTS.map((v) => v.name), ['strict', 'strict+allowImportingTsExtensions']);
    for (const v of VARIANTS) {
      const cfg = JSON.parse(readFileSync(join(dir, v.file), 'utf8'));
      assert.equal(cfg.compilerOptions.strict, true);
      assert.equal(cfg.compilerOptions.exactOptionalPropertyTypes, true);
      assert.equal(cfg.compilerOptions.allowImportingTsExtensions, v.ext ? true : undefined);
    }
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('a type error in a component outside the old sample makes the clean-project check fail', async () => {
  const {mkdtempSync, rmSync, appendFileSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {spawnSync} = await import('node:child_process');
  const {createRequire} = await import('node:module');
  const {buildCleanProject, VARIANTS} = await import('./vendoring-clean.mjs');
  const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin', 'tsc');
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-neg-'));
  try {
    buildCleanProject(dir);
    appendFileSync(join(dir, 'src/components/buttons/Fab.tsx'), '\nexport const x: number = "x";\n');
    for (const v of VARIANTS) {
      const r = spawnSync(process.execPath, [tsc, '-p', v.file, '--pretty', 'false'], {cwd: dir, encoding: 'utf8'});
      assert.match(`${r.stdout}${r.stderr}`, /Fab\.tsx.*error TS2322/, `${v.name} did not report the Fab.tsx error`);
    }
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('every known-failing allowlist entry names a real file', async () => {
  const {KNOWN_FAILING} = await import('./vendoring-clean.mjs');
  for (const f of KNOWN_FAILING) assert.ok(existsSync(join(root, f)), `${f} is on the allowlist but does not exist`);
});
