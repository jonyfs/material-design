/* Which screens AppShell shows while a detail is pushed or popped. Free of React, so node:test can cover it. */

/**
 * One visit to a screen. `id` changes on every move, so a detail opened again is a new screen, never the one still
 * leaving. It stays when only the layout changes (a tablet is turned), so an open detail keeps its state, and inside
 * the pane, which shows one detail after another in the same place. `leaving` is the screen on its way out: the
 * section, or the detail shown under an earlier id.
 *
 * @typedef {{screen: string, params?: Record<string, unknown>, title?: string}} Route
 * @typedef {{section: string, depth: number, route: Route | null, push: boolean}} Place `push`: details cover the section (no pane)
 * @typedef {Place & {id: number, dir: 1 | -1, leaving: null | 'section' | {id: number, route: Route}}} Scene
 */

/** @param {Place} now @returns {Scene} */
function firstScene(now) {
  return {...now, id: 0, dir: 1, leaving: null};
}

/**
 * The scene after `prev`, or `prev` itself when nothing changed. Only a push or a pop inside one section moves.
 * Sections are peers and the pane sits beside its list, so those changes are instant. A move that interrupts another
 * drops the screen that was leaving.
 * @param {Scene} prev @param {Place} now @returns {Scene}
 */
function nextScene(prev, now) {
  if (prev.section === now.section && prev.depth === now.depth && prev.push === now.push) {
    return prev.route === now.route ? prev : {...prev, route: now.route}; // replace: the same visit
  }
  const moves = prev.section === now.section && prev.push && now.push;
  const sameVisit = (prev.section === now.section && prev.depth === now.depth) || (!prev.push && !now.push);
  return {
    ...now,
    id: sameVisit ? prev.id : prev.id + 1,
    dir: now.depth > prev.depth ? 1 : -1,
    leaving: !moves ? null : prev.route ? {id: prev.id, route: prev.route} : 'section',
  };
}

/** Transition `id` has ended. A later one keeps its leaving screen. @param {Scene} scene @param {number} id @returns {Scene} */
function settle(scene, id) {
  return scene.id === id && scene.leaving ? {...scene, leaving: null} : scene;
}

module.exports = {firstScene, nextScene, settle};
