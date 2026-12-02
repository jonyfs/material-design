import React from 'react';
import {loadTenant, peekTenant, ui, type Dataset} from '../engine/engine';
import type {Customer, Appointment, ClubMembership, Membership, Row} from '../engine/generate';
import {identityOf, type Identity} from '../../tenants/identity';

export type Persona = 'client' | 'barber' | 'owner' | 'frontDesk';
export type ViewState = 'data' | 'loading' | 'empty' | 'error';
export type Density = 'comfortable' | 'compact';
/** `anchor` is the engine anchor; `late` is 4 hours before the client's next visit; `live` is 20 minutes into it. */
export type Clock = 'anchor' | 'late' | 'live';

export const PERSONAS: {key: Persona; label: string; blurb: string; icon: string}[] = [
  {key: 'client', label: 'Client', blurb: 'Book, rebook and manage visits at your shop.', icon: 'person'},
  {key: 'barber', label: 'Barber', blurb: 'Your day, the queue and your clients.', icon: 'content_cut'},
  {key: 'owner', label: 'Owner', blurb: 'Pulse, money, team and the look of the shop.', icon: 'storefront'},
  {key: 'frontDesk', label: 'Front desk', blurb: 'Floor, check-in and checkout.', icon: 'door_front'},
];

/** The client signed in for the demo: a returning club member, or a brand new one in the empty view state. */
export interface ClientView {
  customer: Customer;
  isNew: boolean;
  visits: Appointment[];
  upcoming: Appointment[];
  past: Appointment[];
  club: ClubMembership | null;
  clubPlan: Row | null;
  favourite: Membership | null;
}

export interface Suite {
  slug: string;
  ds: Dataset;
  identity: Identity;
  tz: string;
  currency: string;
  nowMs: number;
  /** First bookable day (the anchor Monday is closed at most shops, see ui-core). */
  startDay: string;
  fellBack: boolean;
  client: ClientView;
  barbers: Membership[];
  density: Density;
  viewState: ViewState;
  /** Story control: a scripted rival takes the first slot the client confirms. */
  contested: boolean;
  openSwitcher: () => void;
}

const Ctx = React.createContext<Suite | null>(null);
export const SuiteProvider = Ctx.Provider;
export function useSuite(): Suite {
  const v = React.useContext(Ctx);
  if (!v) throw new Error('useSuite needs the Barber Suite app above it');
  return v;
}
/** Spacing unit of the screens: 16 comfortable, 12 compact. */
export const useGap = () => (useSuite().density === 'compact' ? 12 : 16);

const clientCache = new WeakMap<Dataset, Map<string, ClientView>>();
/** The demo client of a tenant. Memoised per dataset: the same object every render. */
export function clientOf(ds: Dataset, isNew: boolean): ClientView {
  let per = clientCache.get(ds);
  if (!per) { per = new Map(); clientCache.set(ds, per); }
  const key = isNew ? 'new' : 'member';
  const hit = per.get(key);
  if (hit) return hit;
  const barbers = ui.barbersOf(ds);
  const counts = new Map<string, number>();
  for (const a of ds.appointments) if (a.customerId) counts.set(a.customerId, (counts.get(a.customerId) ?? 0) + 1);
  const members = ds.clubMemberships.filter((m) => m.status === 'active' || m.status === 'past_due');
  const byVisits = (a: {customerId: string}, b: {customerId: string}) => (counts.get(b.customerId) ?? 0) - (counts.get(a.customerId) ?? 0);
  const best = [...members].sort(byVisits)[0];
  const real = (best && ds.customers.find((c) => c.id === best.customerId)) || ds.customers.find((c) => c.hasAccount) || ds.customers[0];
  const customer: Customer = isNew
    ? {...real, id: `${ds.meta.code}_new1`, firstName: 'Alex', lastName: 'Rowe', createdAt: ds.meta.nowMs, favoriteMembershipId: barbers[0].id, preferences: {styleNote: '', usualMin: 0}}
    : real;
  const visits = isNew ? [] : ds.appointments.filter((a) => a.customerId === customer.id).sort((a, b) => b.startMs - a.startMs);
  const club = isNew ? null : ds.clubMemberships.find((m) => m.customerId === customer.id && m.status !== 'closed' && m.status !== 'withdrawn') ?? null;
  const view: ClientView = {
    customer, isNew, visits,
    upcoming: visits.filter((a) => a.startMs >= ds.meta.nowMs && (a.status === 'confirmed' || a.status === 'proposed')).sort((a, b) => a.startMs - b.startMs),
    past: visits.filter((a) => a.startMs < ds.meta.nowMs),
    club,
    clubPlan: club ? ds.clubPlans.find((p) => p.id === club.planId) ?? null : null,
    favourite: barbers.find((b) => b.id === customer.favoriteMembershipId) ?? barbers[0],
  };
  per.set(key, view);
  return view;
}

export type Loaded = {status: 'loading'} | {status: 'error'; message: string} | {status: 'ready'; ds: Dataset};

/**
 * Lazy tenant loading with a loading, error and ready state. `forced` is the story control: `loading` never leaves the
 * loading state, `error` starts in the error state; Retry then loads for real.
 */
export function useTenantData(slug: string, forced: ViewState): {state: Loaded; retry: () => void} {
  const [released, setReleased] = React.useState(false);
  const [tick, setTick] = React.useState(0);
  const [state, setState] = React.useState<Loaded>(() => { const hit = forced === 'data' || forced === 'empty' ? peekTenant(slug) : null; return hit ? {status: 'ready', ds: hit} : {status: 'loading'}; });
  React.useEffect(() => {
    let alive = true;
    if (forced === 'loading' && !released) { setState({status: 'loading'}); return undefined; }
    if (forced === 'error' && !released) { setState({status: 'error', message: 'The shop could not be loaded. Check the connection and try again.'}); return undefined; }
    const hit = peekTenant(slug);
    if (hit) { setState((s) => (s.status === 'ready' && s.ds === hit ? s : {status: 'ready', ds: hit})); return undefined; }
    setState({status: 'loading'});
    loadTenant(slug).then((ds) => alive && setState({status: 'ready', ds}), (e: unknown) => alive && setState({status: 'error', message: e instanceof Error ? e.message : 'The shop could not be loaded.'}));
    return () => { alive = false; };
  }, [slug, forced, released, tick]);
  return {state, retry: () => { setReleased(true); setTick((t) => t + 1); }};
}

export {identityOf};
