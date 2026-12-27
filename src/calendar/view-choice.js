/* Which views the Calendar offers and which one it draws (#370), kept free of React so node:test can cover it. */

const ALL_VIEWS = ['day', 'days', 'week', 'workweek', 'month', 'year', 'list', 'timeline'];
/* a phone draws these as three days, so it offers "days" in their place */
const AS_DAYS = ['week', 'workweek'];

/**
 * `views` limits what is offered, in its order; empty or unusable, it is ignored. A `current` view it does not list gives
 * way to the first listed one. Returns `view` (the app's vocabulary), `effView` (what is drawn), `options` for the picker
 * (`show` is the radio, `value` the view it selects) and `allows(view)` for the keyboard and the in-grid shortcuts.
 */
function chooseViews({views, current, compact, hasResources}) {
  const usable = (v) => ALL_VIEWS.includes(v) && (v !== 'timeline' || hasResources);
  const given = [...new Set(views || [])].filter(usable);
  const listed = given.length ? given : ALL_VIEWS.filter(usable);
  const drawn = (v) => (compact && AS_DAYS.includes(v) ? 'days' : v);
  /* on a phone the "days" radio selects `days` when listed, else the listed week it stands for */
  const view = !given.length || listed.includes(current) || (compact && current === 'days' && listed.some((v) => AS_DAYS.includes(v))) ? current : listed[0];
  const options = [];
  for (const v of listed) {
    const show = drawn(v);
    if (!options.some((o) => o.show === show)) options.push({show, value: listed.includes(show) ? show : v});
  }
  return {view, effView: drawn(view), options, allows: (v) => listed.includes(v)};
}

/* The grids with wider columns than the one on screen: a grid opens a day into one of these, or into the list. */
const NARROWER = {day: [], days: ['day'], week: ['day', 'days'], workweek: ['day', 'days']};

/**
 * The view a press on a day or on a "+N" (`fold`) opens, or undefined when none would show more of it. `from` is the drawn
 * view, `shows(view)` whether that view draws the day.
 */
function dayTarget({from, fold, compact, allows, shows}) {
  const narrower = NARROWER[from];
  /* the day view already draws its header's day; only what it folds needs somewhere else */
  const wanted = from === 'day' && !fold ? ['day'] : narrower ? [...narrower, 'list'] : ['day', 'days', 'week', 'workweek', 'list'];
  return wanted.find((v) => allows(v) && (v === 'list' || shows(compact && AS_DAYS.includes(v) ? 'days' : v)));
}

export {ALL_VIEWS, chooseViews, dayTarget};
export default {ALL_VIEWS, chooseViews, dayTarget};
