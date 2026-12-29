import {expect, userEvent, waitFor, within} from 'storybook/test';
import type {BarberSuiteProps} from '../features/shell/App';
import type {Device} from '../../_shared';

/** Shared by BarberSuite.stories.tsx and the device story modules: the arguments, the play helpers and the viewport-independent setup. */

export type Args = BarberSuiteProps & {device: Device};
export const TENANTS = ['old-mill', 'neon-fade', 'gilded-chair', 'corner-cuts', 'beard-blade-lab', 'studio-nine'];

export const defaultArgs: Args = {device: 'auto', tenant: 'old-mill', persona: 'client', density: 'comfortable', viewState: 'data', clock: 'anchor', contested: false, barberTab: 'today'};


export const SLOW = {timeout: 15000};

export const ready = async (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  await c.findByRole('button', {name: /Switch shop or view/}, SLOW);
  return c;
};

/** The computed primary colour variable and the corner radius of the first button: what a re-skin changes. */
export const skin = (canvasElement: HTMLElement) => {
  const root = canvasElement.querySelector('[data-tenant]');
  if (!root) return {tenant: '', primary: '', radius: ''};
  const btn = root.querySelector('[role="button"]');
  return {tenant: root.getAttribute('data-tenant') ?? '', primary: getComputedStyle(root).getPropertyValue('--md-sys-color-primary').trim(), radius: btn ? getComputedStyle(btn).borderTopLeftRadius : ''};
};

/* ---- Front desk (floor, calendar, checkout, clients) ---- */
export const frontArgs: Partial<Args> = {persona: 'frontDesk', device: 'desktop'};

export const frontReady = async (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  await c.findByRole('radio', {name: 'Floor'}, SLOW);
  return c;
};

/** The Floor section heading is visible once the front desk shell is ready (used by the device and mode stories). */
export const frontSmoke = async ({canvasElement}: {canvasElement: HTMLElement}) => {
  const c = await frontReady(canvasElement);
  await expect(await c.findByRole('heading', {name: 'Floor'})).toBeVisible();
};

/* ---- Owner back office ---- */
export const ownerReady = async (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  await c.findByRole('heading', {name: 'Pulse'}, SLOW);
  return c;
};

export const ownerArgs: Partial<Args> = {persona: 'owner', device: 'desktop'};

/** Pulse heading and the first KPI tile are present and visible (used by the mode stories). */
export const ownerSmoke = async ({canvasElement}: {canvasElement: HTMLElement}) => {
  const c = await ownerReady(canvasElement);
  await expect(await c.findByRole('heading', {name: 'Pulse'})).toBeVisible();
  await expect(await c.findByLabelText(/^Revenue: /)).toBeVisible();
};

/** The first three steps of the wizard with the pointer: a cut, anyone, the first free time. Stops on the review step. */
export const bookToReview = async (c: ReturnType<typeof within>) => {
  await userEvent.click(await c.findByRole('button', {name: 'Book'}));
  await userEvent.click((await c.findAllByRole('checkbox'))[0]);
  await userEvent.click(await c.findByRole('button', {name: 'Next'}));
  await userEvent.click(await c.findByRole('button', {name: 'Next'}));
  const times = await c.findAllByRole('button', {name: /^\d{1,2}:\d{2} (AM|PM)$/}, SLOW);
  await userEvent.click(times[0]);
  await userEvent.click(await c.findByRole('button', {name: 'Next'}));
  await c.findByText(/Review and confirm/);
};

/* Barber persona: Today and Week, built on the engine's day agenda. The barber view has no shop switch, so these wait for its heading. */
export const barberReady = async (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  await c.findByRole('heading', {name: 'Today'}, SLOW);
  return c;
};

/** neon-fade is open on the anchor day, so the barber's day is today and check-in is offered. */
export const barberArgs = {persona: 'barber' as const, device: 'phone' as const, tenant: 'neon-fade'};

/* Barber sections Queue, Clients and Me. Each opens by the barberTab control; the keyboard stories start on Today and tab to the section. */
export type BarberTabArg = 'today' | 'week' | 'queue' | 'clients' | 'me';

export const barberTabArgs = (barberTab: BarberTabArg, extra: Partial<Args> = {}) => ({...barberArgs, barberTab, ...extra});

export const screenReady = async (canvasElement: HTMLElement, heading: string) => {
  const c = within(canvasElement);
  await c.findByRole('heading', {name: heading}, SLOW);
  return c;
};

/** Tab from the focused element until the matcher accepts it; the tab bar, the fields and the buttons are all in the tab order. */
export const tabTo = async (matches: (el: Element) => boolean) => {
  for (let i = 0; i < 80 && !matches(document.activeElement ?? document.body); i++) await userEvent.tab();
  return matches(document.activeElement ?? document.body);
};

export const named = (name: RegExp | string) => (el: Element) => {
  const label = el.getAttribute('aria-label') ?? el.textContent ?? '';
  return typeof name === 'string' ? label === name : name.test(label);
};

/** Visible on the phone: laid out, inside the viewport, and the topmost hit at its centre (a clipping scroll region fails this). */
export const expectVisible = async (canvasElement: HTMLElement, c: ReturnType<typeof within>, text: string, scroll = false) => {
  const win = canvasElement.ownerDocument.defaultView ?? window;
  const el = await c.findByText(text);
  if (scroll) el.scrollIntoView({block: 'center'});
  const box = el.getBoundingClientRect();
  expect(box.width, `${text}: width`).toBeGreaterThan(0);
  expect(box.height, `${text}: height`).toBeGreaterThan(0);
  expect(box.top, `${text}: top in viewport`).toBeGreaterThanOrEqual(0);
  expect(box.bottom, `${text}: bottom in viewport`).toBeLessThanOrEqual(win.innerHeight);
  // The web touch target is an invisible aria-hidden overlay (no paint): skip it when checking what is on top.
  const top = win.document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    .find((h) => !h.hasAttribute('data-md-touch-target')) ?? null;
  expect(top !== null && el.contains(top), `${text}: clipped or covered`).toBe(true);
};

/* ---- Row names (WCAG 2.5.3) ---- */
const words = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * The name of each button holds the text it draws, joined as a screen's text is: without spaces between elements.
 * axe's `label-content-name-mismatch` only reads what is scrolled into view, so this reads every match, and it leaves
 * the last one on screen for the rule itself.
 */
export const expectDrawnTextInName = async (buttons: HTMLElement[]) => {
  for (const button of buttons) {
    const drawn = button.cloneNode(true) as HTMLElement;
    drawn.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
    await expect(words(button.getAttribute('aria-label')!)).toContain(words(drawn.textContent!));
  }
  buttons[buttons.length - 1].scrollIntoView({block: 'center'});
};
