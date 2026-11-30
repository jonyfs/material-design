// @ts-check
// The static exports (scheme files, tokens.json/css, themes.css, contrast-high.css) must carry exactly the status
// roles the generator would write now, so the files and the runtime resolver cannot drift apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('status roles in the static exports are up to date', () => {
  const script = fileURLToPath(new URL('../../scripts/generate-semantic-roles.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [script, '--check'], {encoding: 'utf8'});
  assert.equal(r.status, 0, r.stderr || r.stdout);
});
