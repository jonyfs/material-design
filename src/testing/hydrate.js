/**
 * Server render in one reduced-motion preference, hydration in another, the way a visitor meets a
 * server-rendered page. Plain JS: the repo has no `@types/react-dom`.
 */
import {createElement, useEffect} from 'react';
import {createRoot, hydrateRoot} from 'react-dom/client';
import {renderToString} from 'react-dom/server';
import {REDUCED_QUERY} from '../reducedMotion';

/** Replaces the reduced-motion media query only; `set` flips it live. */
export function fakeReducedMedia(initial) {
  const real = window.matchMedia;
  const listeners = new Set();
  const mq = {
    matches: initial,
    addEventListener: (_t, f) => listeners.add(f),
    removeEventListener: (_t, f) => listeners.delete(f),
  };
  window.matchMedia = (q) => (q === REDUCED_QUERY ? mq : real.call(window, q));
  return {
    set(v) {
      mq.matches = v;
      listeners.forEach((f) => f());
    },
    restore() {
      window.matchMedia = real;
    },
  };
}

const attach = () => document.body.appendChild(document.createElement('div'));

function Committed({onCommit, children}) {
  useEffect(onCommit, [onCommit]);
  return children;
}

/**
 * HTML from a server that cannot know the preference, hydrated by a browser that answers `reduced`.
 * `onServerHtml` sees the markup before React hydrates it.
 */
export async function hydrate(element, reduced, onServerHtml) {
  const media = fakeReducedMedia(false);
  const container = attach();
  let committed;
  const done = new Promise((resolve) => (committed = resolve));
  const tree = createElement(Committed, {onCommit: committed}, element);
  container.innerHTML = renderToString(tree);
  media.set(reduced);
  await onServerHtml?.(container);
  const errors = [];
  const root = hydrateRoot(container, tree, {onRecoverableError: (e) => errors.push(e)});
  /* `hydrateRoot` returns before it hydrates: the server markup is already there, so wait for the effects. */
  await done;
  return {container, errors, media, unmount: () => { root.unmount(); container.remove(); media.restore(); }};
}

/** A client-only mount. */
export function mount(element, reduced) {
  const media = fakeReducedMedia(reduced);
  const container = attach();
  const root = createRoot(container);
  root.render(element);
  return {container, media, unmount: () => { root.unmount(); container.remove(); media.restore(); }};
}
