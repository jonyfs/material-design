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

test('normalizeUnit converts kg to g and l to ml and leaves others alone', () => {
  assert.deepStrictEqual(L.normalizeUnit(1.5, 'kg'), {qty: 1500, unit: 'g'});
  assert.deepStrictEqual(L.normalizeUnit(2, 'l'), {qty: 2000, unit: 'ml'});
  assert.deepStrictEqual(L.normalizeUnit(3, 'tsp'), {qty: 3, unit: 'tsp'});
  assert.deepStrictEqual(L.normalizeUnit(2, ''), {qty: 2, unit: ''});
});

test('shoppingList: 1 kg of flour in the pantry covers 200 g needed', () => {
  const rs = [{id: 'x', name: 'Bread', tags: [], minutes: 1, servings: 2, ingredients: [{name: 'flour', qty: 200, unit: 'g'}]}];
  const plan = L.setMeal({}, '2026-06-15', 'dinner', {recipeId: 'x', servings: 2});
  assert.deepStrictEqual(L.shoppingList(plan, rs, [{name: 'flour', qty: 1, unit: 'kg'}]), []);
});

test('shoppingList: names compare without case or spaces, units across kg and g', () => {
  const rs = [{id: 'x', name: 'Bread', tags: [], minutes: 1, servings: 2, ingredients: [{name: 'Flour', qty: 1.5, unit: 'kg'}]}];
  const plan = L.setMeal({}, '2026-06-15', 'dinner', {recipeId: 'x', servings: 2});
  const list = L.shoppingList(plan, rs, [{name: ' flour ', qty: 500, unit: 'g'}]);
  assert.deepStrictEqual(list.map((i) => [i.name, i.qty, i.unit]), [['flour', 1, 'kg']]);
});

test('shoppingList: a pantry row with no unit does not cover an ingredient in grams', () => {
  const rs = [{id: 'x', name: 'Bread', tags: [], minutes: 1, servings: 2, ingredients: [{name: 'butter', qty: 50, unit: 'g'}]}];
  const plan = L.setMeal({}, '2026-06-15', 'dinner', {recipeId: 'x', servings: 2});
  assert.strictEqual(L.shoppingList(plan, rs, [{name: 'butter', qty: 2, unit: ''}])[0].qty, 50);
});

test('addToPantry keeps base units: rows end up in g or ml and merge across units', () => {
  const p = [{key: 'a', name: 'flour', qty: 1, unit: 'kg', group: 'Dry goods'}];
  const out = L.addToPantry(p, {name: 'Flour', qty: 500, unit: 'g'}, 'k2');
  assert.strictEqual(out.length, 1);
  assert.deepStrictEqual([out[0].qty, out[0].unit], [1500, 'g']);
  const out2 = L.addToPantry(p, {name: 'oil', qty: 1, unit: 'l'}, 'k3');
  assert.strictEqual(out2.length, 2);
  assert.deepStrictEqual([out2[1].name, out2[1].qty, out2[1].unit, out2[1].key], ['oil', 1000, 'ml', 'k3']);
  assert.strictEqual(p[0].qty, 1);
});

test('addToPantry: 4 g added to 1 kg is not lost, 250 ml to 1 l either', () => {
  const kg = [{key: 'a', name: 'flour', qty: 1, unit: 'kg', group: 'x'}];
  assert.deepStrictEqual(L.addToPantry(kg, {name: 'flour', qty: 4, unit: 'g'}, 'n')[0].qty, 1004);
  const l = [{key: 'a', name: 'milk', qty: 1000, unit: 'ml', group: 'x'}];
  assert.deepStrictEqual(L.addToPantry(l, {name: 'milk', qty: 250, unit: 'ml'}, 'n')[0].qty, 1250);
  assert.deepStrictEqual(L.addToPantry([{key: 'a', name: 'milk', qty: 1, unit: 'l', group: 'x'}], {name: 'milk', qty: 250, unit: 'ml'}, 'n')[0].qty, 1250);
});

test('addToPantry: repeated small additions do not drift', () => {
  let p = [{key: 'a', name: 'salt', qty: 0, unit: 'g', group: 'x'}];
  for (let i = 0; i < 30; i++) p = L.addToPantry(p, {name: 'salt', qty: 0.1, unit: 'g'}, `k${i}`);
  assert.strictEqual(p[0].qty, 3);
  let q = [{key: 'a', name: 'rice', qty: 1, unit: 'kg', group: 'x'}];
  for (let i = 0; i < 3; i++) q = L.addToPantry(q, {name: 'rice', qty: 4, unit: 'g'}, `k${i}`);
  assert.strictEqual(q[0].qty, 1012);
});

test('display shows kg and l from 1000 with up to 3 decimals and keeps small values in g and ml', () => {
  assert.deepStrictEqual(L.display(1004, 'g'), {qty: 1.004, unit: 'kg'});
  assert.deepStrictEqual(L.display(999, 'g'), {qty: 999, unit: 'g'});
  assert.deepStrictEqual(L.display(1250, 'ml'), {qty: 1.25, unit: 'l'});
  assert.deepStrictEqual(L.display(2, ''), {qty: 2, unit: ''});
  assert.deepStrictEqual(L.display(0.5, ''), {qty: 0.5, unit: ''});
});

test('addPantryItem works on the app state shape, so spreading its result keeps the counter', () => {
  // The screen does set({...addPantryItem(state, item)}): the result must carry the same field names as the state.
  let st = {pantry: [], pantrySeq: 7, other: 'kept'};
  st = {...st, ...L.addPantryItem(st, {name: 'a', qty: 1, unit: 'ml'})};
  assert.strictEqual(st.pantrySeq, 8);
  st = {...st, ...L.addPantryItem(st, {name: 'a', qty: 1, unit: ''})};
  assert.strictEqual(st.pantrySeq, 9);
  assert.strictEqual(st.other, 'kept');
  assert.deepStrictEqual(st.pantry.map((r) => r.key), ['p-7', 'p-8']);
});

test('two adds after a delete keep unique keys, and an edit or a delete hits exactly one row', () => {
  let st = {pantry: [{key: 'p1', name: 'big', qty: 99999, unit: 'g', group: 'Other'}, {key: 'p2', name: 'rice', qty: 1004, unit: 'g', group: 'Other'}], pantrySeq: 7};
  st = {...st, ...L.addPantryItem(st, {name: 'a', qty: 1, unit: 'ml'})};
  st = {...st, ...L.addPantryItem(st, {name: 'b', qty: 1, unit: ''})};
  st = {...st, pantry: L.removePantryRow(st.pantry, 'p-7')};
  st = {...st, ...L.addPantryItem(st, {name: 'a', qty: 1, unit: ''})};
  const keys = st.pantry.map((r) => r.key);
  assert.strictEqual(new Set(keys).size, keys.length);
  const edited = L.setPantryQty(st.pantry, 'p-9', 51);
  assert.deepStrictEqual(edited.filter((r) => r.qty === 51).map((r) => r.key), ['p-9']);
  assert.strictEqual(edited.find((r) => r.name === 'rice').qty, 1004);
  assert.strictEqual(edited.find((r) => r.name === 'big').qty, 99999);
  assert.strictEqual(L.removePantryRow(edited, 'p-9').length, edited.length - 1);
  assert.ok(L.removePantryRow(edited, 'p-9').every((r) => r.key !== 'p-9'));
});

test('display keeps 0.1 g precision: 1000.4 g is 1.0004 kg, not 1 kg', () => {
  assert.deepStrictEqual(L.display(1000.4, 'g'), {qty: 1.0004, unit: 'kg'});
  assert.deepStrictEqual(L.display(1004, 'g'), {qty: 1.004, unit: 'kg'});
});

test('stepperMax never clamps a row below its own quantity', () => {
  assert.strictEqual(L.stepperMax(250), 99999);
  assert.strictEqual(L.stepperMax(100000), 100000);
  assert.strictEqual(L.stepperMax(250000.4), 250001);
});
