// @ts-check
/**
 * Node-side access to the colour catalogue, for tests and scripts.
 *
 * `theme-schemes.js` imports every scheme without a file extension, which Vite resolves and plain Node ESM
 * does not, so a `node --test` file cannot import the barrel. Each scheme file, however, has no imports at
 * all, so this module reads the directory and imports them one by one with explicit extensions. It is not
 * used by the app; the app goes through `theme-schemes.js`.
 */
import {readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {dirname, join} from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));

/** @typedef {Record<string, string>} Roles */
/** @typedef {{light: Roles, dark: Roles}} Scheme */

/** Every scheme slug in the catalogue (the 101 palettes plus the futurist layer), sorted. */
export function catalogueSlugs() {
  return readdirSync(join(here, 'schemes'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => f.slice(0, -3))
    .sort();
}

/**
 * One catalogue scheme, exactly as `theme-schemes.js` would hand it to `ThemeProvider`.
 * @param {string} slug
 * @returns {Promise<Scheme>}
 */
export async function loadScheme(slug) {
  return (await import(`./schemes/${slug}.js`)).default;
}

/** The baseline M3 scheme, used when no theme is named. */
export async function loadBaseline() {
  return (await import('./tokens.js')).palette;
}

/**
 * Stable short digest of a role map. `ignore` lists keys that are not part of the comparison, so roles
 * added later do not invalidate a golden taken before they existed.
 * @param {Roles} colors
 * @param {ReadonlySet<string>} [ignore]
 */
export function digest(colors, ignore = new Set()) {
  const entries = Object.entries(colors)
    .filter(([k]) => !ignore.has(k))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return createHash('sha256').update(JSON.stringify(entries)).digest('hex').slice(0, 16);
}
