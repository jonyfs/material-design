import LogicModule from './logic';
import {fixtures as f} from '../_shared';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
const raw = unwrap<typeof LogicModule>(LogicModule);

export interface Hub { id: string; name: string; x: number; y: number }
export interface Person { id: string; name: string; first: string; initials: string }
export interface Shipment {
  id: string; from: string; to: string; status: string; progress: number; weightKg: number; parcels: number; courier: Person;
  vehicle: string; delayMin: number; problem: string | null; route: {path: string[]; km: number}; km: number;
}
export const L = {
  ...raw,
  hub: (id: string) => raw.hub(id) as Hub,
  shortestPath: (a: string, b: string, closed: string[] = []) => raw.shortestPath(a, b, closed) as {path: string[]; km: number} | null,
  SHIPMENTS: raw.SHIPMENTS as unknown as Shipment[],
  HUBS: raw.HUBS as Hub[],
  EDGES: raw.EDGES as unknown as [string, string, number][],
  positionAlong: (path: string[], fraction: number) => raw.positionAlong(path, fraction) as {x: number; y: number},
  filterShipments: (list: Shipment[], q: {status: string; query: string}) => raw.filterShipments(list as never, q) as unknown as Shipment[],
  exceptionsOf: (list: Shipment[]) => raw.exceptionsOf(list as never) as unknown as Shipment[],
};

export interface Vehicle { id: string; name: string; driver: Person; load: number; delay: number; status: 'Moving' | 'Idle' | 'Out of service'; at: string }
const drivers = f.people(8, 'rr-drivers') as Person[];
export const VEHICLES: Vehicle[] = Array.from({length: 8}, (_, i) => {
  const r = f.rng(`veh:${i}`);
  return {id: `V-${i + 1}`, name: `Van ${i + 1}`, driver: drivers[i], load: Math.round(r() * 100), delay: f.int(r, 0, 60), status: i === 6 ? 'Out of service' : i === 3 ? 'Idle' : 'Moving', at: L.HUBS[i % L.HUBS.length].id};
});

export interface S {
  status: string;
  query: string;
  page: number;
  from: string;
  to: string;
  closed: string[];
  sheet: boolean;
  tip: string | null;
  resolved: string[];
  undoResolved: string | null;
  archived: string[];
  undoArchived: string | null;
  vehicles: Record<string, Vehicle['status']>;
  assigned: Record<string, string>;
  menu: string | null;
  range: 'week' | 'fortnight';
  fleetFilter: 'All' | Vehicle['status'];
  delivered: string[];
}
export const initialState: S = {
  status: 'All', query: '', page: 1, from: 'h1', to: 'h6', closed: [], sheet: false, tip: null, resolved: [], undoResolved: null, archived: [], undoArchived: null,
  vehicles: Object.fromEntries(VEHICLES.map((v) => [v.id, v.status])), assigned: {}, menu: null, range: 'week', fleetFilter: 'All', delivered: [],
};

export const PAGE_SIZE = 8;
export const hubName = (id: string) => L.hub(id).name;
export const km = (v: number) => `${v} km`;
export const mins = (m: number) => `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`;
export const effStatus = (s: Shipment, delivered: string[]) => (delivered.includes(s.id) ? 'Delivered' : s.status);
export const dayLabels = (n: number) => Array.from({length: n}, (_, i) => f.formatDay(f.daysFromAnchor(-(n - 1 - i))).split(',')[1].trim());
/** Deliveries per day (on time and late) for the analytics chart; deterministic. */
export function deliveriesPerDay(n: number) {
  return Array.from({length: n}, (_, i) => { const r = f.rng(`day:${i}:${n}`); const total = f.int(r, 14, 30); const late = f.int(r, 1, 6); return {onTime: total - late, late}; });
}
