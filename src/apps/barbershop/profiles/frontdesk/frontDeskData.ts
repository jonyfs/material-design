// Front desk read model: one shop day as plain rows for the screens. Names and numbers come from the engine dataset.
import {queries, type Dataset} from '../../features/engine/engine';

export interface VisitItem { id: string; name: string; cents: number }
export interface VisitRow {
  id: string; membershipId: string; startMs: number; endMs: number; status: string;
  client: string; chair: string; barber: string; items: VisitItem[]; subtotalCents: number;
}

const textOf = (v: unknown, fallback: string) => (typeof v === 'string' && v.length > 0 ? v : fallback);

/** Every visit of one shop day, all barbers and chairs, in start order. */
export function visitsOn(ds: Dataset, dayKey: string): VisitRow[] {
  const people = queries.table(ds, 'people');
  const customers = queries.table(ds, 'customers');
  const chairs = queries.table(ds, 'chairs');
  const memberships = queries.table(ds, 'memberships');
  const rows: VisitRow[] = [];
  for (const a of ds.appointments) {
    if (a.dayKey !== dayKey) continue;
    const membership = memberships.get(a.membershipId);
    const person = membership ? people.get(String(membership.personId)) : undefined;
    const customer = a.customerId ? customers.get(a.customerId) : undefined;
    const items = ds.appointmentItems.filter((i) => i.appointmentId === a.id).map((i) => ({id: i.id, name: i.nameSnapshot, cents: i.priceCentsSnapshot}));
    rows.push({
      id: a.id, membershipId: a.membershipId, startMs: a.startMs, endMs: a.endMs, status: a.status,
      client: customer ? `${textOf(customer.firstName, '')} ${textOf(customer.lastName, '')}`.trim() : textOf(a.walkInName, 'Walk-in'),
      chair: textOf(chairs.get(a.chairId)?.name, 'Chair'),
      barber: person ? `${textOf(person.firstName, '')} ${textOf(person.lastName, '')}`.trim() : 'Barber',
      items, subtotalCents: items.reduce((sum, i) => sum + i.cents, 0),
    });
  }
  return rows.sort((x, y) => x.startMs - y.startMs);
}

/** Mean length of the active services in minutes: the wait estimate uses it for each walk-in ahead. */
export function avgServiceMin(ds: Dataset): number {
  const active = ds.services.filter((s) => s.active);
  if (active.length === 0) return 30;
  return Math.round(active.reduce((sum, s) => sum + s.durationMin, 0) / active.length);
}
