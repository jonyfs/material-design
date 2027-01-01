/* Pure logistics logic: a small hub graph, routing, ETA, pagination, filtering. Fictional, deterministic. */
const fx = require('../_shared/fixtures-core');

const HUBS = [
  {id: 'h1', name: 'Alderton Depot', x: 10, y: 20},
  {id: 'h2', name: 'Brookvale Yard', x: 32, y: 14},
  {id: 'h3', name: 'Cresthaven Dock', x: 60, y: 12},
  {id: 'h4', name: 'Dunmore Hub', x: 14, y: 52},
  {id: 'h5', name: 'Eastfield Gate', x: 40, y: 48},
  {id: 'h6', name: 'Harbor Point', x: 70, y: 46},
  {id: 'h7', name: 'Quarry Cross', x: 54, y: 80},
  {id: 'h8', name: 'Linden Park', x: 88, y: 76},
];
const EDGES = [['h1', 'h2', 40], ['h2', 'h3', 35], ['h3', 'h6', 50], ['h1', 'h4', 45], ['h4', 'h5', 30], ['h5', 'h6', 40], ['h2', 'h5', 30], ['h6', 'h7', 25], ['h7', 'h8', 30], ['h3', 'h8', 60]];

const hub = (id) => HUBS.find((h) => h.id === id);
const edgeKm = (a, b) => { const e = EDGES.find(([p, q]) => (p === a && q === b) || (p === b && q === a)); return e ? e[2] : null; };
const neighbours = (id) => EDGES.filter(([a, b]) => a === id || b === id).map(([a, b, km]) => [a === id ? b : a, km]);

/** Dijkstra over the hub graph. `closed` hubs cannot be passed through or used as an end. Returns null when unreachable. */
function shortestPath(from, to, closed = []) {
  if (closed.includes(from) || closed.includes(to)) return null;
  const dist = new Map([[from, 0]]);
  const prev = new Map();
  const todo = new Set(HUBS.map((h) => h.id));
  while (todo.size) {
    let cur = null;
    for (const id of todo) if (dist.has(id) && (cur === null || dist.get(id) < dist.get(cur))) cur = id;
    if (cur === null) return null;
    todo.delete(cur);
    if (cur === to) break;
    for (const [n, km] of neighbours(cur)) {
      if (closed.includes(n)) continue;
      const d = dist.get(cur) + km;
      if (!dist.has(n) || d < dist.get(n)) { dist.set(n, d); prev.set(n, cur); }
    }
  }
  if (!dist.has(to)) return null;
  const path = [to];
  while (path[0] !== from) path.unshift(prev.get(path[0]));
  return {path, km: dist.get(to)};
}

function etaMinutes(km, speedKmh, delayMin) { return Math.round((km / speedKmh) * 60) + delayMin; }

/** Point at `fraction` (0 to 1) of the way along the polyline through the hubs of `path`. */
function positionAlong(path, fraction) {
  const f = Math.max(0, Math.min(1, fraction));
  const pts = path.map(hub);
  if (pts.length === 1) return {x: pts[0].x, y: pts[0].y};
  const segs = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  let target = f * segs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const t = segs[i] === 0 ? 0 : Math.min(1, target / segs[i]);
      return {x: pts[i].x + (pts[i + 1].x - pts[i].x) * t, y: pts[i].y + (pts[i + 1].y - pts[i].y) * t};
    }
    target -= segs[i];
  }
}

function paginate(rows, page, size) {
  const pageCount = Math.max(1, Math.ceil(rows.length / size));
  const p = Math.min(Math.max(1, page), pageCount);
  return {rows: rows.slice((p - 1) * size, p * size), pageCount, page: p};
}

const STATUSES = ['Pending', 'In transit', 'Out for delivery', 'Delivered'];
const PROBLEMS = ['Address not found', 'Weather delay', 'Vehicle breakdown', 'Recipient unavailable'];
const couriers = fx.people(6, 'route-radar');
const SHIPMENTS = Array.from({length: 26}, (_, i) => {
  const r = fx.rng(`ship:${i}`);
  const from = HUBS[i % HUBS.length].id;
  let to = HUBS[(i * 3 + 2) % HUBS.length].id;
  if (to === from) to = HUBS[(i + 1) % HUBS.length].id;
  const route = shortestPath(from, to);
  const hasProblem = i % 6 === 0;
  let status = STATUSES[i % 4];
  if (hasProblem && (status === 'Delivered' || status === 'Pending')) status = 'In transit';
  const progress = status === 'Delivered' ? 1 : status === 'Pending' ? 0 : status === 'Out for delivery' ? 0.8 : 0.2 + r() * 0.5;
  return {
    id: `RR-${1001 + i}`, from, to, status, progress: Math.round(progress * 100) / 100, weightKg: fx.int(r, 2, 180), parcels: fx.int(r, 1, 12),
    courier: couriers[i % couriers.length], vehicle: `V-${(i % 8) + 1}`, delayMin: hasProblem ? fx.int(r, 25, 140) : r() < 0.2 ? fx.int(r, 5, 20) : 0,
    problem: hasProblem ? PROBLEMS[(i / 6) % PROBLEMS.length | 0] : null, route, km: route.km,
  };
});

function filterShipments(list, {status, query}) {
  const q = query.trim().toLowerCase();
  return list.filter((s) => (status === 'All' || s.status === status) && (!q || s.id.toLowerCase().includes(q) || hub(s.from).name.toLowerCase().includes(q) || hub(s.to).name.toLowerCase().includes(q) || s.courier.name.toLowerCase().includes(q)));
}
const exceptionsOf = (list) => list.filter((s) => s.problem && s.status !== 'Delivered');
function statusCounts(list) { const c = {}; for (const st of STATUSES) c[st] = 0; for (const s of list) c[s.status]++; return c; }

/** First pending shipment that is not already assigned to a van and has not been marked delivered. */
function nextPending(list, assignedIds, deliveredIds) {
  return list.find((s) => s.status === 'Pending' && !assignedIds.includes(s.id) && !deliveredIds.includes(s.id));
}
/** The shipment this van was assigned and has not delivered yet: assigning another would silently drop it. */
function heldShipment(assigned, vehicleId, deliveredIds) {
  const id = assigned[vehicleId];
  return id && !deliveredIds.includes(id) ? id : undefined;
}
function planRoute(from, to, closed) {
  if (from === to) return {error: 'Pick two different hubs.'};
  if (closed.includes(from) || closed.includes(to)) return {error: 'The start or the end hub is closed. Reopen it in Route options.'};
  const route = shortestPath(from, to, closed);
  return route ? {route} : {error: 'Every path is closed. Reopen a hub in Route options.'};
}

module.exports = {heldShipment, nextPending, planRoute, HUBS, EDGES, hub, edgeKm, shortestPath, etaMinutes, positionAlong, paginate, STATUSES, PROBLEMS, SHIPMENTS, filterShipments, exceptionsOf, statusCounts};
