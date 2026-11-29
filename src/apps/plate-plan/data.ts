import LogicModule from './logic';
import {fixtures as f} from '../_shared';

export interface Ingredient { name: string; qty: number; unit: string }
export interface Recipe { id: string; name: string; blurb: string; tags: string[]; minutes: number; servings: number; rating: number; ingredients: Ingredient[]; steps: string[] }
export interface Meal { recipeId: string; servings: number }
export type Plan = Record<string, Partial<Record<Slot, Meal>>>;
export type Slot = 'breakfast' | 'lunch' | 'dinner';
export interface PantryItem { key: string; name: string; qty: number; unit: string; group: string }
export interface ListItem { name: string; unit: string; qty: number }

const L = ((LogicModule as {default?: unknown}).default ?? LogicModule) as {
  SLOTS: Slot[];
  scaleQty(q: number, base: number, servings: number): number;
  weekDays(start: string): string[];
  setMeal(p: Plan, day: string, slot: Slot, m: Meal): Plan;
  clearMeal(p: Plan, day: string, slot: Slot): Plan;
  shoppingList(p: Plan, r: Recipe[], pantry: {name: string; qty: number; unit: string}[]): ListItem[];
  filterRecipes(r: Recipe[], o: {query?: string; tags?: string[]; maxMinutes?: number}): Recipe[];
  paginate<T>(items: T[], page: number, size: number): {items: T[]; page: number; pageCount: number};
  slotCounts(p: Plan, days: string[]): Record<Slot, number>;
  parseQty(t: string): number | null;
  normalizeUnit(qty: number, unit: string): {qty: number; unit: string};
  display(qty: number, unit: string): {qty: number; unit: string};
  addPantryItem(s: {pantry: PantryItem[]; pantrySeq: number}, item: {name: string; qty: number; unit: string}, group?: string): {pantry: PantryItem[]; pantrySeq: number};
  setPantryQty(p: PantryItem[], key: string, qty: number): PantryItem[];
  removePantryRow(p: PantryItem[], key: string): PantryItem[];
  stepperMax(qty: number): number;
  addToPantry(p: PantryItem[], item: {name: string; qty: number; unit: string}, key: string, group?: string): PantryItem[];
};
export const {SLOTS, scaleQty, weekDays, setMeal, clearMeal, shoppingList, filterRecipes, paginate, slotCounts, parseQty, normalizeUnit, addToPantry, addPantryItem, setPantryQty, removePantryRow, stepperMax, display} = L;

const ing = (name: string, qty: number, unit = ''): Ingredient => ({name, qty, unit});
export const recipes: Recipe[] = [
  {id: 'lentil', name: 'Lemony lentil soup', blurb: 'A pantry soup that gets better the next day.', tags: ['Vegan', 'Gluten free'], minutes: 35, servings: 4, rating: 4, ingredients: [ing('red lentils', 250, 'g'), ing('onion', 1), ing('carrot', 2), ing('lemon', 1), ing('vegetable stock', 1, 'l')], steps: ['Soften the chopped onion and carrot in oil.', 'Add lentils and stock, simmer for 20 minutes.', 'Blend half, stir in lemon juice and serve.']},
  {id: 'shakshuka', name: 'Baked shakshuka', blurb: 'Eggs poached in a spiced tomato sauce.', tags: ['Vegetarian', 'Quick', 'Gluten free'], minutes: 25, servings: 2, rating: 5, ingredients: [ing('eggs', 4), ing('tomatoes', 400, 'g'), ing('onion', 1), ing('red pepper', 1), ing('cumin', 1, 'tsp')], steps: ['Cook onion and pepper until soft.', 'Add tomatoes and cumin, simmer for 10 minutes.', 'Make wells, crack in the eggs and cover until set.']},
  {id: 'oats', name: 'Overnight oats', blurb: 'Ready when you wake up.', tags: ['Vegetarian', 'Quick'], minutes: 10, servings: 1, rating: 4, ingredients: [ing('rolled oats', 50, 'g'), ing('milk', 150, 'ml'), ing('honey', 1, 'tbsp'), ing('berries', 60, 'g')], steps: ['Stir oats, milk and honey in a jar.', 'Chill overnight.', 'Top with berries.']},
  {id: 'noodles', name: 'Sesame noodle bowl', blurb: 'Cold noodles with a punchy peanut dressing.', tags: ['Vegan', 'Quick'], minutes: 20, servings: 2, rating: 4, ingredients: [ing('wheat noodles', 200, 'g'), ing('cucumber', 1), ing('peanut butter', 3, 'tbsp'), ing('soy sauce', 2, 'tbsp'), ing('carrot', 1)], steps: ['Boil noodles and rinse in cold water.', 'Whisk peanut butter, soy sauce and a splash of water.', 'Toss with noodles and shredded vegetables.']},
  {id: 'tray', name: 'Sheet-pan chicken and potatoes', blurb: 'One tray, very little washing up.', tags: ['Gluten free'], minutes: 55, servings: 4, rating: 5, ingredients: [ing('chicken thighs', 8), ing('potatoes', 700, 'g'), ing('onion', 2), ing('lemon', 1), ing('rosemary', 2, 'tsp')], steps: ['Heat the oven to 220 C.', 'Toss everything with oil, salt and rosemary on a tray.', 'Roast for 40 minutes, turning once.']},
  {id: 'pancakes', name: 'Banana pancakes', blurb: 'Fluffy, with no added sugar.', tags: ['Vegetarian', 'Quick'], minutes: 20, servings: 2, rating: 4, ingredients: [ing('bananas', 2), ing('eggs', 2), ing('flour', 120, 'g'), ing('milk', 150, 'ml'), ing('butter', 20, 'g')], steps: ['Mash bananas and whisk in eggs and milk.', 'Fold in the flour.', 'Fry spoonfuls in butter until golden on both sides.']},
  {id: 'chili', name: 'Smoky bean chili', blurb: 'Freezes well. Serve with rice.', tags: ['Vegan', 'Gluten free'], minutes: 45, servings: 4, rating: 4, ingredients: [ing('kidney beans', 480, 'g'), ing('tomatoes', 400, 'g'), ing('onion', 1), ing('red pepper', 2), ing('smoked paprika', 2, 'tsp')], steps: ['Soften onion and peppers.', 'Add paprika, beans and tomatoes.', 'Simmer for 30 minutes and season.']},
  {id: 'tart', name: 'Caramelised onion tart', blurb: 'Sweet onions in a flaky case.', tags: ['Vegetarian'], minutes: 70, servings: 4, rating: 3, ingredients: [ing('onion', 4), ing('butter', 50, 'g'), ing('flour', 200, 'g'), ing('eggs', 2), ing('thyme', 1, 'tsp')], steps: ['Make the pastry and chill it.', 'Cook the onions slowly for 30 minutes.', 'Fill the case, add egg and bake for 25 minutes.']},
  {id: 'salad', name: 'Crunchy chickpea salad', blurb: 'A lunch that travels well.', tags: ['Vegan', 'Quick', 'Gluten free'], minutes: 15, servings: 2, rating: 4, ingredients: [ing('chickpeas', 400, 'g'), ing('cucumber', 1), ing('tomatoes', 200, 'g'), ing('lemon', 1), ing('parsley', 1, 'bunch')], steps: ['Drain and rinse the chickpeas.', 'Chop everything and combine.', 'Dress with lemon juice and olive oil.']},
];
export const TAGS = ['Vegan', 'Vegetarian', 'Gluten free', 'Quick'];
export const recipeById = (id: string) => recipes.find((r) => r.id === id) ?? recipes[0];

export const TODAY = '2026-06-15';
export const SLOT_LABEL: Record<Slot, string> = {breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner'};
export const initialPlan: Plan = {
  '2026-06-15': {breakfast: {recipeId: 'oats', servings: 1}, dinner: {recipeId: 'shakshuka', servings: 2}},
  '2026-06-16': {lunch: {recipeId: 'salad', servings: 2}, dinner: {recipeId: 'lentil', servings: 4}},
  '2026-06-17': {dinner: {recipeId: 'tray', servings: 4}},
};
export const initialPantry: PantryItem[] = [
  {key: 'p1', name: 'onion', qty: 2, unit: '', group: 'Produce'}, {key: 'p2', name: 'carrot', qty: 1, unit: '', group: 'Produce'},
  {key: 'p3', name: 'flour', qty: 500, unit: 'g', group: 'Dry goods'}, {key: 'p4', name: 'red lentils', qty: 100, unit: 'g', group: 'Dry goods'},
  {key: 'p5', name: 'butter', qty: 100, unit: 'g', group: 'Dairy'}, {key: 'p6', name: 'milk', qty: 500, unit: 'ml', group: 'Dairy'},
];
export const PANTRY_GROUPS = ['Produce', 'Dry goods', 'Dairy'];
export const ALL_INGREDIENTS = [...new Set(recipes.flatMap((r) => r.ingredients.map((i) => i.name)))].sort();
export const me = f.person('plate-plan-me');
export const fmtDay = (iso: string) => f.formatDay(new Date(`${iso}T09:00:00.000Z`));
export const fmtQty = (i: {qty: number; unit: string}) => `${i.qty}${i.unit ? ` ${i.unit}` : ''}`;
