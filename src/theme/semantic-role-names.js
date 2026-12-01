// @ts-check
/** Status role names: plain data, so the default theme path can check for them without the engine. */

/** @typedef {'success'|'warning'|'info'} Semantic */

/** @type {readonly Semantic[]} */
export const SEMANTICS = ['success', 'warning', 'info'];

/** The twelve role names, in the order they are written to the exports. */
export const SEMANTIC_ROLES = SEMANTICS.flatMap((name) => {
  const Name = name.charAt(0).toUpperCase() + name.slice(1);
  return [name, `on${Name}`, `${name}Container`, `on${Name}Container`];
});
