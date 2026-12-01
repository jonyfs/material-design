import test from 'node:test';
import assert from 'node:assert/strict';
import {check, problemsIn} from './check-stories.mjs';

const ok = "const meta = {title: 'A', tags: ['autodocs']};\nexport const Default = {};";

test('a clean file has no problems', () => assert.deepEqual(problemsIn(ok), []));
test('missing Default is reported', () => assert.match(problemsIn(ok.replace('Default', 'Other'))[0], /Default/));
test('missing autodocs is reported', () => assert.match(problemsIn(ok.replace("tags: ['autodocs']", "tags: ['new']"))[0], /autodocs/));
test('accented letters are reported, symbols are not', () => {
  assert.match(problemsIn(ok + "\nconst a = 'Página';").join(), /non-English/);
  assert.deepEqual(problemsIn(ok + "\nconst a = '⌘ °C …';"), []);
});
test('allowlist exempts a failing file and flags a clean one', () => {
  const read = (f) => (f === 'bad' ? 'x' : ok);
  assert.deepEqual(check(['bad'], new Set(['bad']), read), []);
  assert.match(check(['good'], new Set(['good']), read)[0], /remove it/);
  assert.equal(check(['bad'], new Set(), read).length, 1);
});
