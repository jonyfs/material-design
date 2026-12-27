import type {ReactElement} from 'react';
import {expect, waitFor} from 'storybook/test';
// @ts-expect-error react-dom ships no types and the project does not install them
import {hydrateRoot} from 'react-dom/client';
// @ts-expect-error see above
import {renderToString} from 'react-dom/server';

/**
 * Renders `server` to markup, hydrates it with `client`, and expects React to accept it. Pass two elements that differ
 * only in what a server and a browser disagree on, such as the clock: a component that reads it while it renders gets a
 * recoverable error (418) here. Both sides run in this browser, so a render that asks `typeof window` is NOT caught.
 * Returns the hydrated container and the cleanup.
 */
export async function expectHydrates(server: ReactElement, client: ReactElement): Promise<{container: HTMLElement; markup: string; unmount: () => void}> {
  const container = document.createElement('div');
  const markup: string = renderToString(server);
  container.innerHTML = markup;
  document.body.appendChild(container);
  const errors: string[] = [];
  let hydrated = false;
  const root = hydrateRoot(container, client, {onRecoverableError: (e: unknown) => errors.push(String(e))});
  requestAnimationFrame(() => requestAnimationFrame(() => { hydrated = true; }));
  await waitFor(() => expect(hydrated).toBe(true));
  await expect(errors).toEqual([]);
  return {container, markup, unmount: () => { root.unmount(); container.remove(); }};
}
