/**
 * Typed access to the CommonJS engine, and the lazy per-tenant loader.
 *
 * `model`, `queries`, `tenants` and `ui` are small and load with the app. `generate.js` (the 15 thousand row
 * generator) is a dynamic import, and a tenant is built the first time it is asked for, then kept for the page
 * lifetime (the world is one module-level singleton), so switching back to a tenant is instant. The variant engine
 * of the theme (the vendored colour library) is loaded in the same step: a tenant whose scheme is generated would
 * otherwise paint the default scheme for a frame.
 */
import ModelModule from './model';
import QueriesModule from './queries';
import TenantsModule from './tenants';
import UiModule from './ui-core';
import type {Dataset, World} from './generate';
import {loadVariantEngine} from '../../theme/resolve';

const unwrap = <T,>(m: T): T => (m as {default?: T}).default ?? m;
export const model = unwrap(ModelModule);
export const queries = unwrap(QueriesModule);
export const tenants = unwrap(TenantsModule);
export const ui = unwrap(UiModule);

export type {Dataset};

let worldPromise: Promise<World> | null = null;
const loads = new Map<string, Promise<Dataset>>();
const built = new Map<string, Dataset>();
export interface LoadStats { slug: string; ms: number; cached: boolean }
export const stats: LoadStats[] = [];

/** Builds (once) and returns one tenant. Rejects when the tenant is unknown or generation throws. */
export function loadTenant(slug: string): Promise<Dataset> {
  const hit = loads.get(slug);
  if (hit) { stats.push({slug, ms: 0, cached: true}); return hit; }
  if (!tenants.bySlug(slug)) return Promise.reject(new Error(`Unknown shop "${slug}".`));
  const p = (async () => {
    const t0 = performance.now();
    const [gen] = await Promise.all([import('./generate'), loadVariantEngine()]);
    if (!worldPromise) worldPromise = Promise.resolve(gen.default.createWorld({}));
    const world = await worldPromise;
    // Yield once so a loading state can paint before the synchronous build starts.
    await new Promise((r) => setTimeout(r, 0));
    const ds = world.get(slug);
    if (!ds || !Array.isArray(ds.shops) || ds.shops.length === 0) throw new Error(`The shop "${slug}" could not be built.`);
    built.set(slug, ds);
    stats.push({slug, ms: Math.round(performance.now() - t0), cached: false});
    return ds;
  })();
  p.catch(() => loads.delete(slug));
  loads.set(slug, p);
  return p;
}

/** The tenant when it is already built, else `null`: lets a screen skip the loading state on a second visit. */
export function peekTenant(slug: string): Dataset | null { return built.get(slug) ?? null; }
