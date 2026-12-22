/**
 * Decides the accessibility level of every story from one checked-in list, `a11y-gate.json`. See docs/a11y-gate-plan.md.
 *
 * Every story is gated (`error`) unless its id is in `pending`, so a new file or a new story is gated with no edit.
 * `exceptions` names the stories that switch off the check or a rule, or run a single rule. A story outside that list cannot narrow
 * its own check: `resolveA11y` throws, and the story test fails.
 * Both lists may only shrink; scripts/a11y-gate.test.mjs compares them with the commit the change is based on.
 */
export type Exception = {off?: boolean; rulesOff?: string[]; runOnly?: string[]};
export type Gate = {
  /** Story file, then story id, then the axe rules that story fails today. */
  pending: Record<string, Record<string, string[]>>;
  /** Story id, or a file's `title` for a file-level exception. */
  exceptions: Record<string, Exception>;
};
type A11y = Record<string, any>;
/** The globals set by a story that make addon-a11y skip axe. */
type StoryGlobals = {manual?: boolean; ghostStories?: boolean};

const values = (runOnly: any): string[] => (runOnly == null ? [] : Array.isArray(runOnly) ? runOnly : [runOnly.values ?? runOnly].flat());

/** Set keys of `value` that are not in `known`. */
const others = (value: A11y | undefined, known: string[]) => Object.keys(value ?? {}).filter((k) => value![k] != null && value![k] !== false && !known.includes(k));

/**
 * What a story's own parameters take away from the full check. Only the options this list can name are accepted (a rule on or
 * off, `runOnly`): axe also takes a rule's `selector`, `reviewOnFail` or checks, any of which can make a rule find nothing.
 */
export function narrowingOf(a11y: A11y = {}, globals: StoryGlobals = {}): Required<Exception> & {forbidden: string[]} {
  const rules = [...(a11y.config?.rules ?? []), ...Object.entries(a11y.options?.rules ?? {}).map(([id, r]: any) => ({id, ...r}))];
  const forbidden = [
    globals.manual && 'globals.a11y.manual',
    globals.ghostStories && 'globals.ghostStories',
    ...others(a11y, ['test', 'config', 'options']),
    ...others(a11y.config, ['rules']).map((k) => `config.${k}`),
    ...others(a11y.options, ['rules', 'runOnly']).map((k) => `options.${k}`),
    ...rules.flatMap((r) => others(r, ['id', 'enabled']).map((k) => `${k} of rule ${r.id}`)),
  ].filter(Boolean) as string[];
  return {off: a11y.test === 'off', rulesOff: rules.filter((r) => r.enabled === false).map((r) => r.id), runOnly: values(a11y.options?.runOnly), forbidden};
}

/** The `a11y` parameters a story runs with. `todo` is the inherited default, so on a gated story it is raised, not rejected. */
export function resolveA11y(gate: Gate, story: {id: string; title: string} & StoryGlobals, a11y: A11y = {}, all = false): A11y {
  const allowed = {...gate.exceptions[story.title], ...gate.exceptions[story.id]};
  const own = narrowingOf(a11y, story);
  const extra = [
    ...(own.off && !allowed.off ? ["test: 'off'"] : []),
    ...own.forbidden,
    ...own.rulesOff.filter((r) => !allowed.rulesOff?.includes(r)).map((r) => `rule ${r} off`),
    ...(own.runOnly.length && own.runOnly.join() !== allowed.runOnly?.join() ? [`runOnly ${own.runOnly.join()}`] : []),
  ];
  if (extra.length) throw new Error(`${story.id} narrows its accessibility check (${extra.join(', ')}). Fix the violation instead; see docs/a11y-gate-plan.md.`);
  if (own.off) return a11y;
  const pending = Object.values(gate.pending).some((stories) => story.id in stories);
  if (pending && !all && a11y.test !== 'error') return a11y;
  return {...a11y, test: 'error'};
}

/** Every way `next` is weaker than `base`. Empty when the gate stayed or grew. */
export function weakened(base: Gate, next: Gate): string[] {
  const pending = (g: Gate): Record<string, string[]> => Object.assign({}, ...Object.values(g.pending));
  const before = pending(base);
  const out = Object.entries(pending(next)).flatMap(([id, rules]) => {
    const was = before[id];
    if (!was) return [`${id}: added to \`pending\``];
    return rules.filter((r) => !was.includes(r)).map((r) => `${id}: rule ${r} added to \`pending\``);
  });
  for (const [key, e] of Object.entries(next.exceptions)) {
    const was = base.exceptions[key];
    if (!was) out.push(`${key}: added to \`exceptions\``);
    else if ((e.off && !was.off) || e.rulesOff?.some((r) => !was.rulesOff?.includes(r)) || (e.runOnly && e.runOnly.join() !== was.runOnly?.join())) out.push(`${key}: exception widened`);
  }
  return out;
}
