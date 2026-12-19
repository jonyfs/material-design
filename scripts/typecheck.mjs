#!/usr/bin/env node
// `pnpm typecheck`: type-checks the project with TypeScript 7 (the native compiler).
//
// Two TypeScript versions are installed on purpose:
//   - `typescript-7` (an npm alias of `typescript@7.0.2`) runs this check. It ships only the compiler
//     binary, no JavaScript compiler API.
//   - `typescript` stays on 5.9.3 because three things need that compiler API (createProgram,
//     createSourceFile, ScriptKind...): Storybook's docgen (react-docgen-typescript), which otherwise
//     falls back to react-docgen and loses union values in the props tables (#199, #222); the
//     vendoring parser in scripts/vendoring-clean.mjs; and the clean-project consumer check in
//     scripts/check-vendoring.mjs, which keeps proving consumers on TypeScript 5.9.
// The bin is resolved from the alias package itself, not from node_modules/.bin/tsc, because both
// packages declare a `tsc` bin and which one wins is an install detail.
import {spawnSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript-7/package.json')), 'bin', 'tsc');

const version = spawnSync(process.execPath, [tsc, '--version'], {encoding: 'utf8'});
console.log(`typecheck: ${(version.stdout || version.stderr).trim()}`);

const result = spawnSync(process.execPath, [tsc, '--noEmit', ...process.argv.slice(2)], {cwd: root, stdio: 'inherit'});
process.exit(result.status ?? 1);
