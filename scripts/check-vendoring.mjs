#!/usr/bin/env node
// Vendoring contract check (docs/vendoring.md). Type-checks what a consumer copies into their own app
// under the strictest compiler flags, so a change that breaks a strict consumer fails here first:
//   1. tsconfig.vendoring.json      the seam files (the clean-project step below covers theme and components)
//   2. tsconfig.vendoring-dts.json  every public .d.ts under docs/components
// Errors that come from node_modules are ignored in step 2 (skipLibCheck must be off to check our own
// .d.ts files, which also turns it off for react-native's); only errors located under docs/ count.
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {analyse, buildCleanProject, copiedOutsideComponents, KNOWN_FAILING, VARIANTS} from './vendoring-clean.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tscBin = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin', 'tsc');

function run(project, keep) {
  const r = spawnSync(process.execPath, [tscBin, '-p', project, '--pretty', 'false'], {cwd: root, encoding: 'utf8'});
  const lines = `${r.stdout}${r.stderr}`.split('\n').filter((l) => /error TS\d+/.test(l));
  return lines.filter(keep);
}

// 3. a clean project holding only a copy of the seams, theme and components, with its own tsconfig,
//    checked as is and with allowImportingTsExtensions (what a vendoring consumer actually has).
if (process.argv.includes('--list')) {
  // The exact set a consumer copies besides src/components and src/theme, from the resolver the check uses.
  const tmp = mkdtempSync(join(tmpdir(), 'vendoring-list-'));
  try {
    buildCleanProject(tmp);
    console.log(copiedOutsideComponents(tmp).join('\n'));
  } finally {
    rmSync(tmp, {recursive: true, force: true});
  }
  process.exit(0);
}

const clean = mkdtempSync(join(tmpdir(), 'vendoring-'));
const cleanProblems = [];
const stale = new Set();
try {
  buildCleanProject(clean);
  const seen = new Map();
  for (const v of VARIANTS) {
    const r = spawnSync(process.execPath, [tscBin, '-p', v.file, '--pretty', 'false'], {cwd: clean, encoding: 'utf8', maxBuffer: 1 << 28});
    const lines = `${r.stdout}${r.stderr}`.split('\n').filter((l) => /error TS\d+/.test(l) && !l.startsWith('node_modules/'));
    const verdict = analyse(clean, lines);
    cleanProblems.push(...verdict.problems.map((l) => `[clean ${v.name}] ${l}`));
    for (const f of verdict.stale) seen.set(f, (seen.get(f) ?? 0) + 1);
  }
  // An entry is stale only when it passes in every variant.
  for (const [f, n] of seen) if (n === VARIANTS.length) stale.add(f);
  for (const f of stale) cleanProblems.push(`stale allowlist entry, remove it from KNOWN_FAILING in scripts/vendoring-clean.mjs: ${f}`);
} catch (e) {
  cleanProblems.push(String(e.message ?? e));
} finally {
  rmSync(clean, {recursive: true, force: true});
}

const problems = [
  ...run('tsconfig.vendoring.json', () => true),
  ...run('tsconfig.vendoring-dts.json', (l) => l.startsWith('docs/')),
  ...cleanProblems,
];

if (problems.length) {
  console.error(`vendoring check failed (${problems.length} errors under the strict flags in docs/vendoring.md):`);
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}
console.log('vendoring check passed: seam files, public .d.ts and a clean-project copy of the theme and components compile under the strict flags' + (KNOWN_FAILING.length ? ` (minus ${KNOWN_FAILING.length} allowlisted file(s) in scripts/vendoring-clean.mjs)` : ' (the KNOWN_FAILING allowlist is empty: every copied file passes)'));
