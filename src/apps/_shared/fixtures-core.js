/* Deterministic fictional data. Names are invented combinations; emails use reserved example domains. */

/** Fixed "today" for every app, so stories never depend on the clock. */
const ANCHOR = new Date('2026-06-15T09:00:00.000Z');

const FIRST = ['Ana', 'Marcus', 'Priya', 'Tomas', 'Leila', 'Owen', 'Mira', 'Jonas', 'Salma', 'Felix', 'Noor', 'Dario', 'Ines', 'Kofi', 'Yara', 'Ilan', 'Bruna', 'Teo', 'Lena', 'Rafi'];
const LAST = ['Varga', 'Okoye', 'Lindqvist', 'Marchetti', 'Haddad', 'Sorensen', 'Ibarra', 'Nakamura', 'Duarte', 'Kowalski', 'Mbeki', 'Fontaine', 'Rahman', 'Castell', 'Brandt', 'Quinn'];
const COMPANY_A = ['North', 'Bright', 'Cedar', 'Harbor', 'Summit', 'Willow', 'Ember', 'Atlas', 'Juniper', 'Orchard'];
const COMPANY_B = ['Works', 'Labs', 'Goods', 'Studio', 'Collective', 'Supply', 'Partners', 'Foundry'];
const STREETS = ['Maple', 'Quarry', 'Linden', 'Foundry', 'Garden', 'Mill', 'Harbor', 'Cobalt'];
const STREET_KIND = ['Street', 'Avenue', 'Lane', 'Road'];
const CITIES = ['Alderton', 'Brookvale', 'Cresthaven', 'Dunmore', 'Eastfield'];
const DOMAINS = ['example.com', 'example.org', 'example.net'];
const ROLES = ['primary', 'secondary', 'tertiary'];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** mulberry32 seeded by a string. Returns a function giving floats in [0, 1). */
function rng(seed) {
  let a = hash(String(seed));
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(r, list) { return list[Math.floor(r() * list.length)]; }
function int(r, min, max) { return min + Math.floor(r() * (max - min + 1)); }
function amount(r, min, max) { return Math.round((min + r() * (max - min)) * 100) / 100; }

function money(v, currency = '$') {
  const abs = Math.abs(v).toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  return `${v < 0 ? '-' : ''}${currency}${abs}`;
}

function person(seed) {
  const r = rng(`person:${seed}`);
  const first = pick(r, FIRST), last = pick(r, LAST);
  return {
    id: `p-${hash(`person:${seed}`).toString(36)}`,
    name: `${first} ${last}`,
    first, last,
    initials: `${first[0]}${last[0]}`,
    email: `${first}.${last}@${pick(r, DOMAINS)}`.toLowerCase(),
  };
}

/** n distinct people: unique ids, and unique names while the name pool allows (FIRST x LAST combinations). */
function people(n, seed = 'people') {
  const names = new Set();
  return Array.from({length: n}, (_, i) => {
    let p = person(`${seed}:${i}`);
    for (let k = 1; names.has(p.name) && k <= 200; k++) p = person(`${seed}:${i}~${k}`);
    names.add(p.name);
    return {...p, id: `${p.id}-${i}`};
  });
}

function company(seed) {
  const r = rng(`company:${seed}`);
  const name = `${pick(r, COMPANY_A)} ${pick(r, COMPANY_B)}`;
  return {id: `c-${hash(`company:${seed}`).toString(36)}`, name, initials: name.split(' ').map((w) => w[0]).join(''), domain: `${name.toLowerCase().replace(/ /g, '')}.example.com`};
}

function address(seed) {
  const r = rng(`address:${seed}`);
  const line = `${int(r, 10, 980)} ${pick(r, STREETS)} ${pick(r, STREET_KIND)}`;
  const city = pick(r, CITIES);
  return {line, city, full: `${line}, ${city}`};
}

function daysFromAnchor(n, hours = 0) {
  return new Date(ANCHOR.getTime() + n * 86400000 + hours * 3600000);
}

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** UTC-based so output never depends on the viewer's time zone. */
function formatDay(d) { return `${DOW[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; }
function formatTime(d) {
  const h = d.getUTCHours();
  return `${h % 12 || 12}:${String(d.getUTCMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
function relativeDay(d) {
  const diff = Math.round((d.getTime() - ANCHOR.getTime()) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return diff < 0 ? `${-diff} days ago` : `In ${diff} days`;
}

/** Stable Material role for a name, for token-colored avatars and image placeholders. */
function tonePair(name) {
  return {role: ROLES[hash(String(name)) % ROLES.length]};
}

export {ANCHOR, rng, pick, int, amount, money, person, people, company, address, daysFromAnchor, formatDay, formatTime, relativeDay, tonePair, hash};
export default {ANCHOR, rng, pick, int, amount, money, person, people, company, address, daysFromAnchor, formatDay, formatTime, relativeDay, tonePair, hash};
