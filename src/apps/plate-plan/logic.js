/* Pure meal-plan, shopping-list, filter and paging logic for Plate Plan. Dates are ISO strings (YYYY-MM-DD). */
const SLOTS = ['breakfast', 'lunch', 'dinner'];
const round2 = (n) => Math.round(n * 100) / 100;

function scaleQty(qty, base, servings) { return round2(qty * servings / base); }

function weekDays(startIso) {
  const [y, m, d] = startIso.split('-').map(Number);
  return Array.from({length: 7}, (_, i) => new Date(Date.UTC(y, m - 1, d + i)).toISOString().slice(0, 10));
}

function setMeal(plan, day, slot, meal) {
  return {...plan, [day]: {...(plan[day] || {}), [slot]: meal}};
}

function clearMeal(plan, day, slot) {
  const {[slot]: _gone, ...rest} = plan[day] || {};
  const {[day]: _day, ...others} = plan;
  return Object.keys(rest).length ? {...others, [day]: rest} : others;
}

const UNITS = {g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000]};
const cleanName = (n) => String(n).trim().toLowerCase();

/** Converts kg to g and l to ml; every other unit (and no unit) stays as it is. */
function normalizeUnit(qty, unit) {
  const u = UNITS[unit];
  return u ? {qty: round2(qty * u[1]), unit: u[0]} : {qty, unit};
}

/** A base quantity (g, ml) shown in kg or l from 1000 up, with 0.1 g or ml precision. Only for display: stored quantities stay in base units. */
function display(qty, unit) {
  if (unit === 'g' && qty >= 1000) return {qty: Math.round(qty * 10) / 10000, unit: 'kg'};
  if (unit === 'ml' && qty >= 1000) return {qty: Math.round(qty * 10) / 10000, unit: 'l'};
  return {qty: round2(qty), unit};
}

/** Ingredients for every planned meal, merged by name and unit, minus what the pantry already holds. */
function shoppingList(plan, recipes, pantry) {
  const need = new Map();
  for (const day of Object.values(plan)) {
    for (const meal of Object.values(day)) {
      const r = recipes.find((x) => x.id === meal.recipeId);
      if (!r) continue;
      for (const ing of r.ingredients) {
        const base = normalizeUnit(scaleQty(ing.qty, r.servings, meal.servings), ing.unit);
        const key = `${cleanName(ing.name)}|${base.unit}`;
        const cur = need.get(key) || {name: cleanName(ing.name), unit: base.unit, qty: 0};
        cur.qty = round2(cur.qty + base.qty);
        need.set(key, cur);
      }
    }
  }
  const have = (i) => pantry.filter((p) => cleanName(p.name) === i.name && normalizeUnit(p.qty, p.unit).unit === i.unit)
    .reduce((n, p) => n + normalizeUnit(p.qty, p.unit).qty, 0);
  return [...need.values()].map((i) => ({name: i.name, ...display(round2(i.qty - have(i)), i.unit)})).filter((i) => i.qty > 0);
}

const round6 = (n) => Math.round(n * 1e6) / 1e6;

/** Adds an item to the pantry. Rows are kept in base units (g, ml, pieces): the same name in a compatible unit grows the existing row, otherwise a new row. */
function addToPantry(pantry, item, key, group = 'Other') {
  const add = normalizeUnit(item.qty, item.unit);
  const i = pantry.findIndex((p) => cleanName(p.name) === cleanName(item.name) && normalizeUnit(p.qty, p.unit).unit === add.unit);
  if (i === -1) return [...pantry, {key, name: cleanName(item.name), qty: add.qty, unit: add.unit, group}];
  return pantry.map((p, n) => {
    if (n !== i) return p;
    const have = normalizeUnit(p.qty, p.unit);
    return {...p, qty: round6(have.qty + add.qty), unit: have.unit};
  });
}

/**
 * State step used by the Pantry and Shopping screens. It takes and returns the app state fields (`pantry`, `pantrySeq`),
 * so the screens spread the result straight into the store and the counter can not land in a field nobody reads.
 * Every add takes the next number of a counter that never goes back, so keys stay unique after deletes.
 */
function addPantryItem(state, item, group) {
  return {pantry: addToPantry(state.pantry, item, `p-${state.pantrySeq}`, group), pantrySeq: state.pantrySeq + 1};
}

function setPantryQty(pantry, key, qty) { return pantry.map((r) => (r.key === key ? {...r, qty} : r)); }
function removePantryRow(pantry, key) { return pantry.filter((r) => r.key !== key); }

/** Largest value a row stepper accepts: never below the row's own quantity, so the first Decrease cannot clamp. */
function stepperMax(qty) { return Math.max(99999, Math.ceil(qty)); }

function filterRecipes(recipes, {query = '', tags = [], maxMinutes = Infinity} = {}) {
  const q = query.trim().toLowerCase();
  return recipes.filter((r) => (!q || r.name.toLowerCase().includes(q) || r.ingredients.some((i) => i.name.includes(q)))
    && tags.every((t) => r.tags.includes(t)) && r.minutes <= maxMinutes);
}

function paginate(items, page, size) {
  const pageCount = Math.max(1, Math.ceil(items.length / size));
  const p = Math.min(Math.max(1, page), pageCount);
  return {items: items.slice((p - 1) * size, p * size), page: p, pageCount};
}

function slotCounts(plan, days) {
  const out = {breakfast: 0, lunch: 0, dinner: 0};
  for (const d of days) for (const s of SLOTS) if (plan[d] && plan[d][s]) out[s] += 1;
  return out;
}

function parseQty(text) {
  const t = String(text).trim();
  if (!t || !/^\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

module.exports = {normalizeUnit, display, addToPantry, addPantryItem, setPantryQty, removePantryRow, stepperMax, SLOTS, scaleQty, weekDays, setMeal, clearMeal, shoppingList, filterRecipes, paginate, slotCounts, parseQty};
