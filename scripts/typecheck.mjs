#!/usr/bin/env node
// `pnpm typecheck`: type-checks the project with TypeScript 7 (the native compiler).
//
// Two TypeScript versions are installed on purpose:
//   - `typescript-7` (an npm alias of `typescript@7.0.2`) runs this check. It ships the native compiler
//     and only an unstable new API, not the classic JavaScript compiler API.
//   - `typescript` stays on 5.9.3 because three things need that compiler API (createProgram,
//     createSourceFile, ScriptKind...): Storybook's docgen (react-docgen-typescript), which otherwise
//     falls back to react-docgen and loses union values in the props tables (#199, #222); the
//     vendoring parser in scripts/vendoring-clean.mjs; and the clean-project consumer check in
//     scripts/check-vendoring.mjs, which keeps proving consumers on TypeScript 5.9.
// The bin is resolved from the alias package itself, not from node_modules/.bin/tsc, because both
// packages declare a `tsc` bin and which one wins is an install detail.
// `typescript-7` is not a registered npm name: it must only ever be installed through the
// `npm:typescript@7.x` specifier. checkAliasPackage refuses to run any other package behind that name
// (a squatted `typescript-7`, or a bot that rewrites the specifier to a bare version).
import {spawnSync} from 'node:child_process';
import {readFileSync, realpathSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

export function checkAliasPackage(pkg) {
  if (pkg?.name !== 'typescript') {
    throw new Error(`typecheck: typescript-7 resolves to package "${pkg?.name}", expected the npm:typescript@7.x alias`);
  }
  if (!/^7\./.test(pkg.version ?? '')) {
    throw new Error(`typecheck: typescript-7 resolves to typescript ${pkg.version}, expected 7.x`);
  }
}

function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const require = createRequire(import.meta.url);
  const pkgJson = require.resolve('typescript-7/package.json');
  checkAliasPackage(JSON.parse(readFileSync(pkgJson, 'utf8')));
  const tsc = join(dirname(pkgJson), 'bin', 'tsc');

  const version = spawnSync(process.execPath, [tsc, '--version'], {encoding: 'utf8'});
  console.log(`typecheck: ${(version.stdout || version.stderr || '').trim()}`);

  const result = spawnSync(process.execPath, [tsc, '--noEmit', ...process.argv.slice(2)], {cwd: root, stdio: 'inherit'});
  process.exit(result.status ?? 1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) main();
