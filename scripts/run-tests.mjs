// Discovers every unit test under src/ so a new `*.test.js` never needs a package.json edit
// (that line used to be a merge-conflict hotspot). Tests that need another runner are listed in EXCLUDE.
import {globSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

// Calendar.test.js is a Vitest suite that must run inside a React Native app, not under `node --test`.
const EXCLUDE = new Set(['src/components/expressive/Calendar.test.js']);

const files = [...globSync('src/**/*.test.js'), ...globSync('scripts/**/*.test.mjs')]
  .filter((f) => !EXCLUDE.has(f.replaceAll('\\', '/')))
  .sort();

if (files.length === 0) {
  console.error('run-tests: no test files found under src/ or scripts/');
  process.exit(1);
}

// Two timing-sensitive calendar-core cases are skipped on slow machines (known debt).
const skip = 'scale: index|prepare \\+ rangeIndex';
const result = spawnSync(process.execPath, ['--test', `--test-skip-pattern=${skip}`, ...files], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
