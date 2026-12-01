import {userEvent} from 'storybook/test';

/** Client coordinates of the point `frac` (0 = visual left, 1 = visual right) of the way across `el`, at its mid height. */
export const pointAt = (el: HTMLElement, frac: number) => {
  const r = el.getBoundingClientRect();
  return {clientX: r.left + r.width * frac, clientY: r.top + r.height / 2};
};


/** Wait `ms`: for a gesture the component needs a frame between, or for the first layout pass that measures its width. */
export const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** A real mouse click at `frac` across `el`; the pause lets the responder finish the gesture before the next one starts. */
export const clickAt = async (el: HTMLElement, frac: number) => {
  await userEvent.pointer([{keys: '[MouseLeft]', target: el, coords: pointAt(el, frac)}]);
  await pause(100);
};

/* user-event leaves `pageX` at 0 on the events it builds, and a responder reads `pageX` to measure a drag. Native
   MouseEvents built here carry real page coordinates, so the drag is measured like a real mouse. */
const mouse = (el: HTMLElement, type: 'mousedown' | 'mousemove' | 'mouseup', frac: number) =>
  el.dispatchEvent(new MouseEvent(type, {...pointAt(el, frac), bubbles: true, cancelable: true, button: 0, buttons: type === 'mouseup' ? 0 : 1}));

/** A real mouse drag from `from` to `to` (fractions across `el`), released at the end. */
export const dragAcross = async (el: HTMLElement, from: number, to: number) => {
  mouse(el, 'mousedown', from);
  await pause(50);
  mouse(el, 'mousemove', (from + to) / 2);
  await pause(50);
  mouse(el, 'mousemove', to);
  await pause(50);
  mouse(el, 'mouseup', to);
  await pause(100);
};
