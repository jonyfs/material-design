const test = require('node:test');
const assert = require('node:assert');
const L = require('./logic');

const recipes = [
  {id: 'r1', name: 'Lentil soup', tags: ['Vegan'], minutes: 35, servings: 4, ingredients: [{name: 'lentils', qty: 200, unit: 'g'}, {name: 'onion', qty: 1, unit: ''}]},
  {id: 'r2', name: 'Onion tart', tags: ['Vegetarian'], minutes: 60, servings: 2, ingredients: [{name: 'onion', qty: 3, unit: ''}, {name: 'butter', qty: 50, unit: 'g'}]},
];

test('scaleQty scales by servings and rounds to 2 decimals', () => {
  assert.strictEqual(L.scaleQty(200, 4, 2), 100);
  assert.strictEqual(L.scaleQty(1, 3, 1), 0.33);
});

test('weekDays returns 7 consecutive ISO dates', () => {
  const d = L.weekDays('2026-06-15');
  assert.strictEqual(d.length, 7);
  assert.strictEqual(d[0], '2026-06-15');
  assert.strictEqual(d[6], '2026-06-21');
  assert.strictEqual(L.weekDays('2026-06-29')[3], '2026-07-02');
});

test('setMeal and clearMeal never mutate', () => {
  const p0 = {};
  const p1 = L.setMeal(p0, '2026-06-15', 'dinner', {recipeId: 'r1', servings: 2});
  assert.deepStrictEqual(p0, {});
  assert.strictEqual(p1['2026-06-15'].dinner.recipeId, 'r1');
  const p2 = L.clearMeal(p1, '2026-06-15', 'dinner');
  assert.deepStrictEqual(p2, {});
});

test('shoppingList merges ingredients, scales by servings and subtracts the pantry', () => {
  let plan = L.setMeal({}, '2026-06-15', 'dinner', {recipeId: 'r1', servings: 2}); // 100 g lentils, 0.5 onion
  plan = L.setMeal(plan, '2026-06-16', 'lunch', {recipeId: 'r2', servings: 2}); // 3 onion, 50 g butter
  const pantry = [{name: 'butter', qty: 20, unit: 'g'}, {name: 'lentils', qty: 500, unit: 'g'}];
  const list = L.shoppingList(plan, recipes, pantry);
  const by = Object.fromEntries(list.map((i) => [i.name, i]));
  assert.strictEqual(by.onion.qty, 3.5);
  assert.strictEqual(by.butter.qty, 30);
  assert.strictEqual(by.lentils, undefined);
});

test('filterRecipes: query, tags (all must match), max minutes', () => {
  assert.deepStrictEqual(L.filterRecipes(recipes, {query: 'tart'}).map((r) => r.id), ['r2']);
  assert.deepStrictEqual(L.filterRecipes(recipes, {tags: ['Vegan']}).map((r) => r.id), ['r1']);
  assert.deepStrictEqual(L.filterRecipes(recipes, {maxMinutes: 40}).map((r) => r.id), ['r1']);
  assert.strictEqual(L.filterRecipes(recipes, {}).length, 2);
});

test('paginate returns the page slice and clamps the page', () => {
  const items = [1, 2, 3, 4, 5];
  assert.deepStrictEqual(L.paginate(items, 1, 2), {items: [1, 2], page: 1, pageCount: 3});
  assert.deepStrictEqual(L.paginate(items, 9, 2), {items: [5], page: 3, pageCount: 3});
  assert.deepStrictEqual(L.paginate([], 1, 2), {items: [], page: 1, pageCount: 1});
});

test('slotCounts counts planned meals per slot for the days given', () => {
  let plan = L.setMeal({}, '2026-06-15', 'dinner', {recipeId: 'r1', servings: 2});
  plan = L.setMeal(plan, '2026-06-16', 'dinner', {recipeId: 'r2', servings: 2});
  plan = L.setMeal(plan, '2026-06-16', 'lunch', {recipeId: 'r2', servings: 2});
  assert.deepStrictEqual(L.slotCounts(plan, L.weekDays('2026-06-15')), {breakfast: 0, lunch: 1, dinner: 2});
});

test('parseQty accepts decimals and rejects junk', () => {
  assert.strictEqual(L.parseQty('2.5'), 2.5);
  assert.strictEqual(L.parseQty(' 3 '), 3);
  assert.strictEqual(L.parseQty('abc'), null);
  assert.strictEqual(L.parseQty('-1'), null);
  assert.strictEqual(L.parseQty(''), null);
});
