import test from 'node:test';
import assert from 'node:assert/strict';
import {copyText, copyAnnouncement, copyButtonName} from './clipboard.js';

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
test('returns false where there is no clipboard at all (native)', async () => {
  assert.equal(await copyText('x', {}), false);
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
