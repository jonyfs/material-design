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

/** Ingredients for every planned meal, merged by name and unit, minus what the pantry already holds. */
function shoppingList(plan, recipes, pantry) {
  const need = new Map();
  for (const day of Object.values(plan)) {
    for (const meal of Object.values(day)) {
      const r = recipes.find((x) => x.id === meal.recipeId);
      if (!r) continue;
      for (const ing of r.ingredients) {
        const key = `${ing.name}|${ing.unit}`;
        const cur = need.get(key) || {name: ing.name, unit: ing.unit, qty: 0};
        cur.qty = round2(cur.qty + scaleQty(ing.qty, r.servings, meal.servings));
        need.set(key, cur);
      }
    }
  }
  const have = (i) => pantry.filter((p) => p.name === i.name && p.unit === i.unit).reduce((n, p) => n + p.qty, 0);
  return [...need.values()].map((i) => ({...i, qty: round2(i.qty - have(i))})).filter((i) => i.qty > 0);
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

module.exports = {SLOTS, scaleQty, weekDays, setMeal, clearMeal, shoppingList, filterRecipes, paginate, slotCounts, parseQty};
