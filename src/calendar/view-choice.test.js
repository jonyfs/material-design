const test = require('node:test');
const assert = require('node:assert');
const {chooseViews, dayTarget} = require('./view-choice');

const pick = (o) => chooseViews({current: 'week', compact: false, hasResources: false, ...o});
const shown = (c) => c.options.map((o) => o.show);

test('without `views` every view is offered, resources only when there are some', () => {
  assert.deepStrictEqual(shown(pick({})), ['day', 'days', 'week', 'workweek', 'month', 'year', 'list']);
  assert.deepStrictEqual(shown(pick({hasResources: true})).at(-1), 'timeline');
  /* a `timeline` view with no resources keeps drawing its empty state */
  assert.strictEqual(pick({current: 'timeline'}).view, 'timeline');
});

test('`views` limits the options, in the order given, and a view not listed falls back to the first', () => {
  const c = pick({views: ['month', 'day', 'month'], current: 'week'});
  assert.deepStrictEqual(shown(c), ['month', 'day']);
  assert.strictEqual(c.view, 'month');
  assert.strictEqual(c.effView, 'month');
  assert.strictEqual(c.allows('day'), true);
  assert.strictEqual(c.allows('week'), false);
});

test('compact: week and work week are one "days" option that keeps the listed view', () => {
  assert.deepStrictEqual(shown(pick({compact: true})), ['day', 'days', 'month', 'year', 'list']);
  assert.strictEqual(pick({compact: true}).effView, 'days');
  const c = pick({compact: true, views: ['week', 'month']});
  assert.deepStrictEqual(c.options, [{show: 'days', value: 'week'}, {show: 'month', value: 'month'}]);
  assert.strictEqual(c.view, 'week');
  assert.strictEqual(c.effView, 'days');
  assert.deepStrictEqual(pick({compact: true, views: ['week', 'days']}).options, [{show: 'days', value: 'days'}]);
});

test('an empty or unusable `views` is ignored', () => {
  assert.strictEqual(shown(pick({views: []})).length, 7);
  assert.strictEqual(shown(pick({views: ['timeline']})).length, 7);
});

test('a day press never resolves to a grid as wide as the one on screen', () => {
  const to = (from, views, fold = false, hidden = []) => dayTarget({from, fold, compact: false, allows: (v) => views.includes(v), shows: (v) => !hidden.includes(v)});
  assert.strictEqual(to('week', ['week', 'list']), 'list');
  assert.strictEqual(to('week', ['week', 'workweek']), undefined);
  assert.strictEqual(to('days', ['days', 'week'], true), undefined);
  assert.strictEqual(to('week', ['week', 'days', 'day']), 'day');
  assert.strictEqual(to('day', ['day', 'list'], true), 'list');
  assert.strictEqual(to('day', ['day', 'list']), 'day');
  assert.strictEqual(to('month', ['month', 'week']), 'week');
  assert.strictEqual(to('month', ['month', 'week', 'list'], false, ['week']), 'list');
  assert.strictEqual(to('year', ['year', 'workweek'], false, ['workweek']), undefined);
});
