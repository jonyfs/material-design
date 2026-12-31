const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic');

test('hubs and routes form a connected graph', () => {
  for (const a of L.HUBS) for (const b of L.HUBS) assert.ok(L.shortestPath(a.id, b.id), `${a.id}->${b.id}`);
});

test('shortestPath: same node, direct and multi-hop, and distance matches the edges', () => {
  assert.deepEqual(L.shortestPath('h1', 'h1'), {path: ['h1'], km: 0});
  const r = L.shortestPath('h1', 'h6');
  assert.equal(r.path[0], 'h1');
  assert.equal(r.path[r.path.length - 1], 'h6');
  let km = 0;
  for (let i = 1; i < r.path.length; i++) km += L.edgeKm(r.path[i - 1], r.path[i]);
  assert.equal(km, r.km);
});

test('shortestPath avoids a closed hub when an alternative exists', () => {
  const open = L.shortestPath('h1', 'h6');
  const mid = open.path.find((p) => p !== 'h1' && p !== 'h6');
  const detour = L.shortestPath('h1', 'h6', [mid]);
  assert.ok(detour && !detour.path.includes(mid));
  assert.ok(detour.km >= open.km);
});

test('shortestPath returns null when the destination is closed off', () => {
  assert.equal(L.shortestPath('h1', 'h6', ['h6']), null);
});

test('etaMinutes grows with delay and distance', () => {
  assert.equal(L.etaMinutes(60, 60, 0), 60);
  assert.equal(L.etaMinutes(60, 60, 25), 85);
  assert.ok(L.etaMinutes(120, 60, 0) > L.etaMinutes(60, 60, 0));
});

test('positionAlong interpolates along the path and clamps', () => {
  const path = ['h1', 'h2'];
  const a = L.hub('h1'), b = L.hub('h2');
  assert.deepEqual(L.positionAlong(path, 0), {x: a.x, y: a.y});
  assert.deepEqual(L.positionAlong(path, 1), {x: b.x, y: b.y});
  assert.deepEqual(L.positionAlong(path, 5), {x: b.x, y: b.y});
  const mid = L.positionAlong(path, 0.5);
  assert.ok(Math.abs(mid.x - (a.x + b.x) / 2) < 1e-9);
});

test('paginate slices, clamps the page, and reports page count', () => {
  const rows = Array.from({length: 23}, (_, i) => i);
  assert.deepEqual(L.paginate(rows, 1, 10), {rows: rows.slice(0, 10), pageCount: 3, page: 1});
  assert.equal(L.paginate(rows, 3, 10).rows.length, 3);
  assert.equal(L.paginate(rows, 9, 10).page, 3);
  assert.deepEqual(L.paginate([], 1, 10), {rows: [], pageCount: 1, page: 1});
});

test('filterShipments by status and search text', () => {
  const all = L.SHIPMENTS;
  assert.ok(all.length >= 20);
  const transit = L.filterShipments(all, {status: 'In transit', query: ''});
  assert.ok(transit.every((s) => s.status === 'In transit'));
  const one = L.filterShipments(all, {status: 'All', query: all[3].id.toLowerCase()});
  assert.ok(one.some((s) => s.id === all[3].id));
  assert.deepEqual(L.filterShipments(all, {status: 'All', query: 'zzzz-none'}), []);
});

test('exceptions are shipments with a problem and none is delivered', () => {
  const ex = L.exceptionsOf(L.SHIPMENTS);
  assert.ok(ex.length >= 4);
  assert.ok(ex.every((s) => s.problem && s.status !== 'Delivered'));
});

test('statusCounts adds up to the total', () => {
  const c = L.statusCounts(L.SHIPMENTS);
  assert.equal(Object.values(c).reduce((a, b) => a + b, 0), L.SHIPMENTS.length);
});

test('nextPending skips delivered, assigned and non-pending shipments', () => {
  const list = [{id: 'a', status: 'Pending'}, {id: 'b', status: 'Pending'}, {id: 'c', status: 'In transit'}, {id: 'd', status: 'Pending'}];
  assert.equal(L.nextPending(list, [], []).id, 'a');
  assert.equal(L.nextPending(list, ['a'], []).id, 'b');
  assert.equal(L.nextPending(list, ['a'], ['b']).id, 'd');
  assert.equal(L.nextPending(list, ['a', 'b', 'd'], []), undefined);
});

test('planRoute: same hub is an error, closed destination is an error, otherwise a route', () => {
  assert.match(L.planRoute('h1', 'h1', []).error, /different/);
  assert.match(L.planRoute('h1', 'h6', ['h6']).error, /closed/);
  assert.ok(L.planRoute('h1', 'h6', []).route.km > 0);
});

test('heldShipment names the undelivered shipment a van already holds', () => {
  assert.equal(L.heldShipment({'V-1': 'a'}, 'V-1', []), 'a');
  assert.equal(L.heldShipment({'V-1': 'a'}, 'V-1', ['a']), undefined, 'a delivered shipment frees the van');
  assert.equal(L.heldShipment({'V-1': 'a'}, 'V-2', []), undefined);
});
