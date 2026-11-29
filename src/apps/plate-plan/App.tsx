import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Recipes} from './screens/Recipes';
import {MealPlan} from './screens/MealPlan';
import {Shopping} from './screens/Shopping';
import {Pantry} from './screens/Pantry';
import {Settings} from './screens/Settings';
import {RecipeDetail, CookMode} from './screens/Recipe';
import {initialPlan, initialPantry, TODAY} from './data';
import type {PpState} from './ui';

const sections: AppSection[] = [
  {id: 'recipes', label: 'Recipes', icon: 'menu_book', screen: Recipes, title: 'Plate Plan'},
  {id: 'plan', label: 'Meal Plan', icon: 'calendar_month', screen: MealPlan, title: 'Meal plan'},
  {id: 'list', label: 'Shopping List', icon: 'shopping_basket', screen: Shopping, title: 'Shopping list', badge: true},
  {id: 'pantry', label: 'Pantry', icon: 'kitchen', screen: Pantry},
  {id: 'settings', label: 'Settings', icon: 'settings', screen: Settings},
];

const initialState: PpState = {
  query: '', tags: [], page: 1, avoid: ['tomatoes'], hideAvoided: true, defaultServings: 2, reminders: false,
  ratings: {},
  plan: initialPlan, day: TODAY, view: 'day',
  addSlot: null, pickText: '', pickId: '', pickServings: 2, pickError: '',
  pantry: initialPantry, pantryText: '', pantrySeq: 7, pantryQty: 1, pantryUnit: '', calView: 'month', calDate: TODAY, pantryError: '',
  checked: [], extras: [], extraName: '', extraQty: '', extraError: '', clearOpen: false,
  cooked: {}, toast: '',
};

/** Fictional recipe and meal planner. Sections: Recipes, Meal Plan, Shopping List, Pantry, Settings. Details: recipe, cook mode. */
export function PlatePlanApp({width}: {width?: number}) {
  return <AppShell name="Plate Plan" sections={sections} screens={{recipe: RecipeDetail, cook: CookMode}} initialState={initialState} width={width} />;
}
