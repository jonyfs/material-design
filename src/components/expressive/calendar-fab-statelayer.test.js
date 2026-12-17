import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

/* #214: the new-event FAB dimmed itself to 0.9 opacity on press and had no state layer. M3 feedback is a
   state layer in the content colour over the container, as Fab, Button and IconButton do. */
const src = readFileSync(new URL('./Calendar.tsx', import.meta.url), 'utf8');
const start = src.indexOf("accessibilityLabel={str(S, 'newEvent')}");
const block = src.slice(start - 200, src.indexOf('</Pressable>', start));

test('the new-event FAB does not dim itself on press', () => {
  assert.ok(start > 0, 'FAB block found');
  assert.doesNotMatch(block, /opacity:\s*pressed/);
});

test('the new-event FAB draws a state layer in the on-container colour', () => {
  assert.match(block, /<StateLayer color=\{colors\.onPrimaryContainer\}[^>]*pressed=\{pressed\}/);
});
