const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('./crm-core');

const d = (id, stage, amount, extra = {}) => ({id, stage, amount, name: `Deal ${id}`, company: 'Cedar Works', owner: 'Ana', sourceTeam: 'SMB', ownerTeam: 'SMB', ...extra});

test('advance and retreat stop at the ends', () => {
  assert.equal(c.advance('lead'), 'qualified');
  assert.equal(c.advance('negotiation'), 'won');
  assert.equal(c.advance('won'), null);
  assert.equal(c.advance('lost'), null);
  assert.equal(c.retreat('lead'), null);
  assert.equal(c.retreat('proposal'), 'qualified');
  assert.equal(c.retreat('won'), 'negotiation');
  assert.equal(c.retreat('lost'), 'lead');
});

test('moveStage is immutable and ignores unknown ids', () => {
  const deals = [d('a', 'lead', 100)];
  const next = c.moveStage(deals, 'a', 'proposal');
  assert.equal(next[0].stage, 'proposal');
  assert.equal(deals[0].stage, 'lead');
  assert.equal(c.moveStage(deals, 'zzz', 'won'), deals);
});

test('weighted forecast counts open deals only and rounds to cents', () => {
  assert.equal(c.weighted([]), 0);
  assert.equal(c.weighted([d('a', 'lead', 1000), d('b', 'proposal', 2000), d('c', 'won', 5000), d('d', 'lost', 9000)]), 1100);
  assert.equal(c.weighted([d('a', 'qualified', 7)]), 2);
  assert.equal(c.weighted([d('a', 'lead', 5)]), 1);
});

test('funnel is cumulative, drops lost deals and handles empty', () => {
  assert.deepEqual(c.funnel([]).map((s) => s.value), [0, 0, 0, 0, 0]);
  const f = c.funnel([d('a', 'lead', 1), d('b', 'proposal', 1), d('c', 'won', 1), d('x', 'lost', 1)]);
  assert.deepEqual(f.map((s) => s.value), [3, 2, 2, 1, 1]);
  assert.equal(f[0].label, 'Lead');
});

test('winRate: zero closed deals is 0, exact thresholds', () => {
  assert.equal(c.winRate([d('a', 'lead', 1)]), 0);
  assert.equal(c.winRate([d('a', 'won', 1)]), 100);
  assert.equal(c.winRate([d('a', 'won', 1), d('b', 'lost', 1), d('c', 'lost', 1)]), 33);
  assert.equal(c.winRate([d('a', 'lost', 1)]), 0);
});

test('paginate clamps the page and never reports zero pages', () => {
  const items = [1, 2, 3, 4, 5, 6, 7];
  assert.deepEqual(c.paginate(items, 1, 3), {items: [1, 2, 3], page: 1, pageCount: 3, from: 1, to: 3});
  assert.deepEqual(c.paginate(items, 3, 3), {items: [7], page: 3, pageCount: 3, from: 7, to: 7});
  assert.equal(c.paginate(items, 99, 3).page, 3);
  assert.equal(c.paginate(items, -4, 3).page, 1);
  assert.deepEqual(c.paginate([], 1, 3), {items: [], page: 1, pageCount: 1, from: 0, to: 0});
  assert.equal(c.paginate(items, 1, 0).pageCount, 7);
  assert.equal(c.paginate([1, 2, 3], 1, 3).pageCount, 1);
});

test('filterDeals by stage, owner and trimmed case-insensitive query', () => {
  const deals = [d('a', 'lead', 1, {name: 'Roof Renewal'}), d('b', 'won', 1, {owner: 'Marcus', company: 'Atlas Labs'})];
  assert.equal(c.filterDeals(deals, {}).length, 2);
  assert.deepEqual(c.filterDeals(deals, {stage: 'won'}).map((x) => x.id), ['b']);
  assert.deepEqual(c.filterDeals(deals, {owner: 'Marcus'}).map((x) => x.id), ['b']);
  assert.deepEqual(c.filterDeals(deals, {query: '  roof '}).map((x) => x.id), ['a']);
  assert.deepEqual(c.filterDeals(deals, {query: 'ATLAS'}).map((x) => x.id), ['b']);
  assert.equal(c.filterDeals(deals, {query: 'nothing'}).length, 0);
});

test('sortDeals is stable and does not mutate', () => {
  const deals = [d('a', 'lead', 5), d('b', 'lead', 9), d('c', 'lead', 5)];
  assert.deepEqual(c.sortDeals(deals, 'amount', 'desc').map((x) => x.id), ['b', 'a', 'c']);
  assert.deepEqual(c.sortDeals(deals, 'amount', 'asc').map((x) => x.id), ['a', 'c', 'b']);
  assert.deepEqual(deals.map((x) => x.id), ['a', 'b', 'c']);
});

test('countLabel pluralises 0, 1 and many', () => {
  assert.equal(c.countLabel(0, 'deal'), '0 deals');
  assert.equal(c.countLabel(1, 'deal'), '1 deal');
  assert.equal(c.countLabel(2, 'deal'), '2 deals');
});

test('teamFlows aggregates only hand-offs between different teams', () => {
  const deals = [d('a', 'lead', 1, {sourceTeam: 'SMB', ownerTeam: 'Enterprise'}), d('b', 'lead', 1, {sourceTeam: 'SMB', ownerTeam: 'Enterprise'}), d('c', 'lead', 1)];
  const f = c.teamFlows(deals);
  assert.deepEqual(f.links, [{from: 'SMB', to: 'Enterprise', value: 2}]);
  assert.deepEqual(f.nodes.sort(), ['Enterprise', 'SMB']);
  assert.deepEqual(c.teamFlows([]), {nodes: [], links: []});
});

test('packByCompany sums open pipeline and skips closed deals', () => {
  const deals = [d('a', 'lead', 100), d('b', 'proposal', 50), d('c', 'won', 999), d('e', 'lead', 30, {company: 'Atlas Labs'})];
  assert.deepEqual(c.packByCompany(deals), [{label: 'Cedar Works', value: 150}, {label: 'Atlas Labs', value: 30}]);
});

test('taskDue labels overdue, today, tomorrow and plural days', () => {
  assert.equal(c.taskDue(-1), 'Overdue by 1 day');
  assert.equal(c.taskDue(-3), 'Overdue by 3 days');
  assert.equal(c.taskDue(0), 'Due today');
  assert.equal(c.taskDue(1), 'Due tomorrow');
  assert.equal(c.taskDue(5), 'Due in 5 days');
});

test('parseAmount and validateDeal', () => {
  // Amounts are integer cents.
  assert.equal(c.parseAmount('1,250.50'), 125050);
  assert.equal(c.parseAmount('$0.01'), 1);
  assert.equal(c.parseAmount('1000000000'), 100000000000);
  for (const bad of ['', '   ', 'abc', '-5', '0', '1e999', 'Infinity', 'NaN', '1.234', '1000000001', '9'.repeat(400)]) assert.ok(Number.isNaN(c.parseAmount(bad)), bad);
  assert.ok(Object.keys(c.validateDeal({name: 'Big deal', company: 'X', amount: '9'.repeat(400)})).includes('amount'));
  assert.ok(Object.keys(c.validateDeal({name: 'Big deal', company: 'X', amount: '1e999'})).includes('amount'));
  assert.deepEqual(c.validateDeal({name: 'Roof', company: 'Cedar Works', amount: '100'}), {});
  assert.deepEqual(Object.keys(c.validateDeal({name: ' ', company: '', amount: '0'})).sort(), ['amount', 'company', 'name']);
  assert.ok(c.validateDeal({name: 'A', company: 'X', amount: '5'}).name);
  assert.ok(c.validateDeal({name: 'Ok deal', company: 'X', amount: '-5'}).amount);
});
