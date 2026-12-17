import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* aria-progressbar-name (axe, serious): the per-file progress bar had no name. It is named by its file. */
const src = readFileSync(new URL('./FileUpload.tsx', import.meta.url), 'utf8');

test('the per-file progress bar is named by its file', () => {
  assert.match(src, /<LinearProgress value=\{f\.progress \|\| 0\} accessibilityLabel=\{f\.name\} style=\{\{marginTop: 6\}\} \/>/);
});
