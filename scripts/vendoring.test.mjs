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
    for (const f of ['src/theme/foundations.js', 'src/theme/FoundationLayout.tsx']) assert.ok(!existsSync(join(dir, f)), `${f} only serves Storybook: keep it out of src/theme`);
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

test('every relative import of a copied file resolves inside the clean project (helpers are found by following imports)', async () => {
  const {mkdtempSync, rmSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {buildCleanProject} = await import('./vendoring-clean.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-imp-'));
  try {
    buildCleanProject(dir);
    assert.ok(existsSync(join(dir, 'src/fontScale.js')), 'chipA11y.ts imports ../../fontScale.js, so it must be copied');
    const files = globSync('src/**/*.{ts,tsx,js,jsx}', {cwd: dir});
    const missing = [];
    for (const f of files) {
      for (const m of readFileSync(join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').matchAll(/from\s*'(\.{1,2}\/[^']*)'/g)) {
        const base = join(dirname(join(dir, f)), m[1]);
        const hit = ['', '.ts', '.tsx', '.js', '.jsx', '/index.js', '/index.ts', '/index.tsx'].some((e) => existsSync(base + e))
          || existsSync(base.replace(/\.js$/, '.ts')) || existsSync(base.replace(/\.js$/, '.tsx'));
        if (!hit) missing.push(`${f} -> ${m[1]}`);
      }
    }
    assert.deepEqual(missing, []);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('a new top-level helper imported by a copied component is copied; an unresolvable import fails with a readable message', async () => {
  const {mkdtempSync, rmSync, mkdirSync, writeFileSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {buildCleanProject} = await import('./vendoring-clean.mjs');
  const repo = mkdtempSync(join(tmpdir(), 'vendoring-repo-'));
  const out = mkdtempSync(join(tmpdir(), 'vendoring-out-'));
  const put = (f, text = 'export {};\n') => { mkdirSync(dirname(join(repo, f)), {recursive: true}); writeFileSync(join(repo, f), text); };
  try {
    for (const f of [...SEAMS, 'src/rn-web.d.ts']) put(f);
    put('src/theme/t.ts');
    put('src/components/x/A.tsx', "import {h} from '../../brandNewHelper.js';\nimport {g} from '../../deep.js';\nexport const a = h + g;\n");
    put('src/brandNewHelper.js', "export const h = 1;\n");
    put('src/deep.js', "import {z} from './nested/z.js';\nexport const g = z;\n");
    put('src/nested/z.js', 'export const z = 1;\n');
    buildCleanProject(out, repo);
    assert.ok(existsSync(join(out, 'src/brandNewHelper.js')), 'new top-level helper not copied');
    assert.ok(existsSync(join(out, 'src/nested/z.js')), 'transitive import not copied');
    put('src/components/x/B.tsx', "import {q} from '../../doesNotExist.js';\nexport const b = q;\n");
    const out2 = mkdtempSync(join(tmpdir(), 'vendoring-out-'));
    try {
      assert.throws(() => buildCleanProject(out2, repo), /B\.tsx imports '\.\.\/\.\.\/doesNotExist\.js', which does not resolve/);
    } finally { rmSync(out2, {recursive: true, force: true}); }
  } finally {
    rmSync(repo, {recursive: true, force: true});
    rmSync(out, {recursive: true, force: true});
  }
});

test('analyse: an empty allowlist is a valid state, nothing is stale and every error is a problem', async () => {
  const {mkdtempSync, rmSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {buildCleanProject, analyse, KNOWN_FAILING} = await import('./vendoring-clean.mjs');
  assert.ok(Array.isArray(KNOWN_FAILING));
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-empty-'));
  try {
    buildCleanProject(dir);
    const err = 'src/components/buttons/Fab.tsx(1,1): error TS2322: x';
    assert.deepEqual(analyse(dir, [], []), {problems: [], stale: []});
    assert.deepEqual(analyse(dir, [], undefined).stale, KNOWN_FAILING);
    assert.ok(analyse(dir, [err], []).problems.includes(err));
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('analyse: an allowlisted file that no longer fails is reported stale; a failing one and its importers are not', async () => {
  const {mkdtempSync, rmSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {buildCleanProject, analyse} = await import('./vendoring-clean.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-an-'));
  try {
    buildCleanProject(dir);
    const err = 'src/components/buttons/Fab.tsx(1,1): error TS2322: x';
    // Nothing fails: every entry is stale.
    assert.deepEqual(analyse(dir, [], ['src/components/buttons/Fab.tsx']).stale, ['src/components/buttons/Fab.tsx']);
    // Fab fails and is listed: not stale, and its own error is not a problem (its importers, unlisted, are).
    const listed = analyse(dir, [err], ['src/components/buttons/Fab.tsx']);
    assert.deepEqual(listed.stale, []);
    assert.ok(!listed.problems.includes(err));
    // Fab fails and is not listed: its error is a problem.
    assert.deepEqual(analyse(dir, [err], []).problems.includes(err), true);
    // A file that imports a failing file counts as failing: it is not stale and, unlisted, it is a problem.
    const importer = globSync('src/components/**/*.tsx', {cwd: dir}).find((f) => /from '\.\/Fab'/.test(readFileSync(join(dir, f), 'utf8')));
    if (importer) {
      assert.deepEqual(analyse(dir, [err], ['src/components/buttons/Fab.tsx', importer]).stale, []);
      assert.ok(analyse(dir, [err], ['src/components/buttons/Fab.tsx']).problems.some((p) => p.startsWith(importer)));
    }
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('imports in every quoting and statement form are followed (single, double, backtick, import type, export from, dynamic import)', async () => {
  const {mkdtempSync, rmSync, mkdirSync, writeFileSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {buildCleanProject} = await import('./vendoring-clean.mjs');
  const repo = mkdtempSync(join(tmpdir(), 'vendoring-q-'));
  const out = mkdtempSync(join(tmpdir(), 'vendoring-qo-'));
  const put = (f, text = 'export {};\n') => { mkdirSync(dirname(join(repo, f)), {recursive: true}); writeFileSync(join(repo, f), text); };
  try {
    for (const f of [...SEAMS, 'src/rn-web.d.ts']) put(f);
    put('src/theme/t.ts');
    put('src/components/x/A.tsx', "import {a} from '../../dq.js';\nexport const x = a;\n");
    put('src/dq.js', 'import {b} from "./viaDouble.js";\nimport type {T} from "./typeOnly.js";\nexport * from "./reexport.js";\nconst l = () => import("./lazyDouble.js");\nconst m = () => import(`./lazyTick.js`);\nimport "./sideEffect.js";\nexport const a = b;\n');
    for (const f of ['viaDouble', 'typeOnly', 'reexport', 'lazyDouble', 'lazyTick', 'sideEffect']) put(`src/${f}.js`);
    buildCleanProject(out, repo);
    for (const f of ['viaDouble', 'typeOnly', 'reexport', 'lazyDouble', 'lazyTick', 'sideEffect']) {
      assert.ok(existsSync(join(out, `src/${f}.js`)), `${f}.js was not followed`);
    }
  } finally {
    rmSync(repo, {recursive: true, force: true});
    rmSync(out, {recursive: true, force: true});
  }
});

test('docs/vendoring.md names by path every file the resolver copies outside src/components and src/theme', async () => {
  const {mkdtempSync, rmSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {buildCleanProject, copiedOutsideComponents, listSection} = await import('./vendoring-clean.mjs');
  const section = listSection(doc);
  assert.ok(section, 'docs/vendoring.md needs the list section');
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-doc-'));
  try {
    buildCleanProject(dir);
    const files = copiedOutsideComponents(dir);
    assert.ok(files.includes('tokens/_hct.js'), 'the resolver must reach tokens/_hct.js through the theme code');
    const missing = files.filter((f) => !section.includes(`\`${f}\``));
    assert.deepEqual(missing, [], 'add these paths (in backticks) to docs/vendoring.md; `pnpm check:vendoring --list` prints the set');
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('the clean project type-checks a theme .js file even when no .ts file imports it', async () => {
  const {mkdtempSync, rmSync, mkdirSync, writeFileSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {spawnSync} = await import('node:child_process');
  const {createRequire} = await import('node:module');
  const {buildCleanProject, VARIANTS} = await import('./vendoring-clean.mjs');
  const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin', 'tsc');
  const repo = mkdtempSync(join(tmpdir(), 'vendoring-js-'));
  const out = mkdtempSync(join(tmpdir(), 'vendoring-jso-'));
  const put = (f, text = 'export {};\n') => { mkdirSync(dirname(join(repo, f)), {recursive: true}); writeFileSync(join(repo, f), text); };
  try {
    for (const f of [...SEAMS, 'src/rn-web.d.ts']) put(f);
    put('src/theme/lonely.js', "// @ts-check\n/** @type {number} */\nexport const n = 'not a number';\n");
    put('src/components/x/A.tsx');
    buildCleanProject(out, repo);
    const r = spawnSync(process.execPath, [tsc, '-p', VARIANTS[0].file, '--pretty', 'false'], {cwd: out, encoding: 'utf8'});
    assert.match(`${r.stdout}${r.stderr}`, /src\/theme\/lonely\.js.*error TS2322/);
  } finally {
    rmSync(repo, {recursive: true, force: true});
    rmSync(out, {recursive: true, force: true});
  }
});

test('NODE_ONLY theme files are real, import node:*, are not copied, and the doc says to skip them', async () => {
  const {mkdtempSync, rmSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {buildCleanProject, NODE_ONLY} = await import('./vendoring-clean.mjs');
  assert.ok(NODE_ONLY.includes('src/theme/catalogue-node.js'));
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-node-'));
  try {
    buildCleanProject(dir);
    for (const f of NODE_ONLY) {
      assert.ok(existsSync(join(root, f)), `${f} does not exist`);
      assert.match(read(f), /from\s+'node:/, `${f} does not import node:*`);
      assert.ok(!existsSync(join(dir, f)), `${f} must not be copied`);
      assert.ok(doc.includes(`\`${f}\``), `docs/vendoring.md must tell the consumer to skip ${f}`);
    }
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('the doc-vs-resolver test reads only the dedicated list section, not prose elsewhere', async () => {
  const {listSection} = await import('./vendoring-clean.mjs');
  const text = '# T\n\nprose mentions `src/isDev.js`.\n\n### Files a consumer copies besides components and theme\n\n- `src/rn.ts`\n\n## Next\n\n`src/other.js`\n';
  assert.ok(listSection(text).includes('`src/rn.ts`'));
  assert.ok(!listSection(text).includes('src/isDev.js'));
  assert.ok(!listSection(text).includes('src/other.js'));
  assert.equal(listSection('no such heading'), '');
});

test('import-looking text in strings, templates and trailing comments is not followed; real imports are', async () => {
  const {mkdtempSync, rmSync, writeFileSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {relativeImports} = await import('./vendoring-clean.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-tok-'));
  try {
    const f = join(dir, 'x.js');
    writeFileSync(f, [
      "import {a} from './real1.js'; // import {z} from './trailingComment.js'",
      'const doc = `import {y} from "./inTemplate.js"`;',
      "const str = \"from './inString.js'\";",
      "const s2 = 'import(\"./inString2.js\")';",
      "/* import './inBlock.js' */",
      'export * from "./real2.js";',
      "const lazy = () => import('./real3.js');",
      'import type {T} from "./real4.js";',
    ].join('\n'));
    assert.deepEqual(relativeImports(f).sort(), ['./real1.js', './real2.js', './real3.js', './real4.js']);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('the import follower reads what a module resolver reads: regex literals, template expressions, JSX, every extension', async () => {
  const {mkdtempSync, rmSync, writeFileSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {relativeImports} = await import('./vendoring-clean.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'vendoring-ts-'));
  try {
    const run = (name, text) => { const f = join(dir, name); writeFileSync(f, text); return relativeImports(f).sort(); };
    // A lone backtick in a regex literal must not swallow the rest of the file.
    assert.deepEqual(run('a.js', "const r = /`/;\nexport * from './z.js';\n"), ['./z.js']);
    // `/\/*/` is a regex, not the start of a block comment.
    assert.deepEqual(run('b.js', "const r = /\\/*/;\nimport './after.js';\n"), ['./after.js']);
    // An import() inside a template expression is real code.
    assert.deepEqual(run('c.js', 'const t = `x ${await import("./q.js")} y`;\n'), ['./q.js']);
    // Not followed: string, template text, comments.
    assert.deepEqual(run('d.js', [
      "const a = \"import x from './s1.js'\";",
      "const b = 'export * from \"./s2.js\"';",
      'const c = `import "./s3.js"`;',
      "// import './s4.js'",
      "/* import './s5.js' */",
      "import './real.js'; // import './s6.js'",
    ].join('\n')), ['./real.js']);
    // Every extension; JSX needs the right script kind.
    assert.deepEqual(run('e.jsx', "import './j.js';\nexport const E = () => <div a=\"x\">{'/'}</div>;\n"), ['./j.js']);
    assert.deepEqual(run('f.tsx', "import type {T} from './t.js';\nexport const F = <T,>(p: T) => <b>{String(p)}</b>;\nconst m = require('./r.js');\n"), ['./r.js', './t.js']);
    assert.deepEqual(run('g.mjs', "export {a} from './m.js';\nconst l = import('./l.js');\n"), ['./l.js', './m.js']);
    assert.deepEqual(run('h.ts', "import a = require('./eq.js');\nexport type X = import('./ty.js').Y;\nimport 'pkg';\n"), ['./eq.js', './ty.js']);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('relativeImports equals ts.preProcessFile on every real source file under src, tokens and scripts', async () => {
  const {globSync} = await import('node:fs');
  const {createRequire} = await import('node:module');
  const {relativeImports} = await import('./vendoring-clean.mjs');
  const ts = createRequire(import.meta.url)('typescript');
  const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
  const files = ['src', 'tokens', 'scripts'].flatMap((d) => globSync(`${d}/**/*.{ts,tsx,js,jsx,mjs}`, {cwd: repo}))
    .filter((f) => !f.includes('node_modules'));
  assert.ok(files.length > 500, `expected the whole repository, found ${files.length} files`);
  const diffs = [];
  for (const f of files) {
    const info = ts.preProcessFile(readFileSync(join(repo, f), 'utf8'), true, true);
    const truth = [...new Set(info.importedFiles.map((i) => i.fileName).filter((s) => /^\.{1,2}(\/|$)/.test(s)))].sort();
    const got = [...new Set(relativeImports(join(repo, f)))].sort();
    if (JSON.stringify(truth) !== JSON.stringify(got)) diffs.push(`${f}: preProcessFile ${JSON.stringify(truth)} vs ${JSON.stringify(got)}`);
  }
  assert.deepEqual(diffs, []);
});

test('an ambient .d.ts the consumer copies (rn-web.d.ts) is a root of the clean project: a prop declared only there type-checks, a sibling contract .d.ts is not a root', async () => {
  const {mkdtempSync, rmSync, mkdirSync, writeFileSync} = await import('node:fs');
  const {tmpdir} = await import('node:os');
  const {spawnSync} = await import('node:child_process');
  const {createRequire} = await import('node:module');
  const {buildCleanProject, VARIANTS} = await import('./vendoring-clean.mjs');
  const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin', 'tsc');
  const repo = mkdtempSync(join(tmpdir(), 'vendoring-amb-'));
  const out = mkdtempSync(join(tmpdir(), 'vendoring-ambo-'));
  const put = (f, text = 'export {};\n') => { mkdirSync(dirname(join(repo, f)), {recursive: true}); writeFileSync(join(repo, f), text); };
  try {
    for (const f of SEAMS) put(f);
    put('src/rn-web.d.ts', "import 'react-native';\ndeclare module 'react-native' { interface TextInputProps { focusRing?: boolean } }\n");
    put('src/components/x/A.tsx', "import {TextInput} from 'react-native';\nexport const A = () => <TextInput focusRing />;\n");
    put('src/theme/t.ts');
    put('src/components/x/helper.js');
    put('src/components/x/helper.d.ts', 'export const nope: number = "not a number";\n'); // a sibling contract: must not become a root
    buildCleanProject(out, repo);
    const cfg = JSON.parse(readFileSync(join(out, VARIANTS[0].file), 'utf8'));
    assert.ok(cfg.files.includes('src/rn-web.d.ts'), 'rn-web.d.ts must be a root');
    assert.ok(!cfg.files.some((f) => f.startsWith('src/components/') && f.endsWith('.d.ts')), 'sibling .d.ts must not be a root');
    for (const v of VARIANTS) {
      const r = spawnSync(process.execPath, [tsc, '-p', v.file, '--pretty', 'false'], {cwd: out, encoding: 'utf8'});
      assert.doesNotMatch(`${r.stdout}${r.stderr}`, /A\.tsx/, `${v.name}: focusRing declared in rn-web.d.ts must type-check`);
    }
  } finally {
    rmSync(repo, {recursive: true, force: true});
    rmSync(out, {recursive: true, force: true});
  }
});
