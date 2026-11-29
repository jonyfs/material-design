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

/** A base quantity shown in the larger unit once it passes 1000. */
function display(qty, unit) {
  if (unit === 'g' && qty >= 1000) return {qty: round2(qty / 1000), unit: 'kg'};
  if (unit === 'ml' && qty >= 1000) return {qty: round2(qty / 1000), unit: 'l'};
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

/** Adds an item to the pantry: the same name in a compatible unit grows the existing row, otherwise a new row. */
function addToPantry(pantry, item, key, group = 'Other') {
  const add = normalizeUnit(item.qty, item.unit);
  const i = pantry.findIndex((p) => cleanName(p.name) === cleanName(item.name) && normalizeUnit(p.qty, p.unit).unit === add.unit);
  if (i === -1) return [...pantry, {key, name: cleanName(item.name), qty: item.qty, unit: item.unit, group}];
  const row = pantry[i];
  const factor = (UNITS[row.unit] || [row.unit, 1])[1];
  return pantry.map((p, n) => (n === i ? {...p, qty: round2(p.qty + add.qty / factor)} : p));
}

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

module.exports = {normalizeUnit, addToPantry, SLOTS, scaleQty, weekDays, setMeal, clearMeal, shoppingList, filterRecipes, paginate, slotCounts, parseQty};
