import test from 'node:test';
import assert from 'node:assert/strict';
import {copyText, copyAnnouncement, copyButtonName, copyOutcome} from './clipboard.js';

const fakeDoc = (ok = true) => {
  const calls = [];
  const area = {style: {}, setAttribute() {}, select() { calls.push('select'); }};
  return {
    calls,
    createElement: () => area,
    body: {appendChild: () => calls.push('append'), removeChild: () => calls.push('remove')},
    execCommand: (c) => { calls.push(c); return ok; },
  };
};

test('uses the async Clipboard API when it works', async () => {
  let written;
  const ok = await copyText('ID-1', {navigator: {clipboard: {writeText: async (v) => { written = v; }}}});
  assert.equal(ok, true);
  assert.equal(written, 'ID-1');
});
test('falls back to execCommand when the Clipboard API rejects, and cleans up', async () => {
  const document = fakeDoc(true);
  const ok = await copyText('ID-2', {navigator: {clipboard: {writeText: async () => { throw new Error('denied'); }}}, document});
  assert.equal(ok, true);
  assert.deepEqual(document.calls, ['append', 'select', 'copy', 'remove']);
});
test('reports failure when execCommand refuses', async () => {
  assert.equal(await copyText('x', {document: fakeDoc(false)}), false);
});
test('returns null (not attempted) where there is no clipboard at all (native)', async () => {
  assert.equal(await copyText('x', {}), null);
});
test('outcome without onCopy: only a working web clipboard counts', () => {
  assert.equal(copyOutcome(true, undefined, false), true);
  assert.equal(copyOutcome(false, undefined, false), false);
  assert.equal(copyOutcome(null, undefined, false), false);
});
test('outcome with onCopy: false or a throw fails, true succeeds', () => {
  assert.equal(copyOutcome(true, false, true), false);
  assert.equal(copyOutcome(false, true, true), true);
  assert.equal(copyOutcome(null, 'threw', true), false);
});
test('outcome with a void onCopy: success only if the web copy did not fail (a failed web copy is not hidden by a callback that returns nothing)', () => {
  assert.equal(copyOutcome(true, undefined, true), true);
  assert.equal(copyOutcome(null, undefined, true), true); // device: no web copy was attempted, onCopy did the work
  assert.equal(copyOutcome(false, undefined, true), false); // web copy was attempted and failed
});
test('announcements: silent when idle, overridable words', () => {
  assert.equal(copyAnnouncement('idle'), '');
  assert.equal(copyAnnouncement('copied'), 'Copied');
  assert.equal(copyAnnouncement('failed'), 'Could not copy');
  assert.equal(copyAnnouncement('copied', {copied: 'Copiado'}), 'Copiado');
  assert.equal(copyAnnouncement('failed', {failed: 'Falhou'}), 'Falhou');
});
test('button name combines the action and the label', () => {
  assert.equal(copyButtonName(undefined, 'Support ID'), 'Copy Support ID');
  assert.equal(copyButtonName('Copiar', 'ID'), 'Copiar ID');
  assert.equal(copyButtonName(undefined, undefined), 'Copy');
});

test('the execCommand fallback gives focus back to the element that had it (#225)', async () => {
  const document = fakeDoc(false);
  const button = {focused: 0, focus() { this.focused++; }};
  document.activeElement = button;
  await copyText('x', {document});
  assert.equal(button.focused, 1);
});
