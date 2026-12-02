const test = require('node:test');
const assert = require('node:assert');
const t = require('./timeline');

test('the now line goes before the first row that starts after now', () => {
  const rows = [{kind: 'appt', id: 'a', startMs: 100}, {kind: 'block', id: 'b', startMs: 300}];
  const out = t.placeNow(rows, 200);
  assert.deepStrictEqual(out.map((r) => r.kind), ['appt', 'now', 'block']);
});

test('the now line goes last when every row started before now', () => {
  const out = t.placeNow([{kind: 'appt', id: 'a', startMs: 100}], 500);
  assert.strictEqual(out[out.length - 1].kind, 'now');
});

test('the now line is absent when now is outside the day', () => {
  const rows = [{kind: 'appt', id: 'a', startMs: 100}];
  assert.strictEqual(t.placeNow(rows, null).some((r) => r.kind === 'now'), false);
});

test('blocks and visits are merged in start order', () => {
  const out = t.merge([{id: 'x', startMs: 300}], [{id: 'y', startMs: 100}]);
  assert.deepStrictEqual(out.map((r) => r.id), ['y', 'x']);
});
