import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Animated} from '../rn';
import {holdSprings} from './holdSprings';

/** The drawn label of the field named `name`: the one that is not the outgoing copy of a crossfade. */
export const fieldLabel = (root: HTMLElement, name: string) =>
  within(root).getAllByText(name).find((el) => el.getAttribute('aria-hidden') !== 'true')!;

/** Where the label's text is drawn: its start edge (from the right in RTL), the middle of its line and its scale on screen. */
export function drawn(label: HTMLElement) {
  const range = label.ownerDocument.createRange();
  range.selectNodeContents(label);
  const text = range.getBoundingClientRect();
  const box = label.getBoundingClientRect();
  const cs = getComputedStyle(label);
  const scale = box.height / label.offsetHeight;
  return {
    start: cs.direction === 'rtl' ? -text.right : text.left,
    middle: (box.top + box.bottom) / 2,
    size: parseFloat(cs.fontSize) * scale,
  };
}

/* Polled: react-native-web draws a new `Animated` value a moment after it is set. */
const expectSpot = (read: () => ReturnType<typeof drawn>, expected: ReturnType<typeof drawn>, what: string) => waitFor(() => {
  const actual = read();
  for (const key of ['start', 'middle', 'size'] as const) {
    expect(Math.abs(actual[key] - expected[key]), `${what}: ${key} ${actual[key]}, expected ${expected[key]}`).toBeLessThanOrEqual(0.6);
  }
});

/**
 * Focuses the empty field `name` and leaves it again, holding the springs: the label starts exactly where it was, is
 * half way at half time and ends where the label of `twin` (the same field with a value, floating since it mounted) is.
 * Then the same the other way round. The two fields must have the same height and start edge.
 */
export async function expectLabelFlight(root: HTMLElement, name: string, twin: string) {
  const input = within(root).getByRole('textbox', {name});
  const top = (n: string) => within(root).getByRole('textbox', {name: n}).getBoundingClientRect().top;
  const now = () => { const d = drawn(fieldLabel(root, name)); return {...d, middle: d.middle - top(name)}; };
  const rest = now();
  const up = drawn(fieldLabel(root, twin));
  up.middle -= top(twin);
  const half = {start: (rest.start + up.start) / 2, middle: (rest.middle + up.middle) / 2, size: (rest.size + up.size) / 2};
  const hold = holdSprings(Animated);
  try {
    await userEvent.click(input);
    await waitFor(() => expect(hold.targets).toContain(1));
    await expectSpot(now, rest, 'floating, start');
    hold.at(0.5);
    await expectSpot(now, half, 'floating, half way');
    hold.release();
    await expectSpot(now, up, 'floating, end');
    hold.at(0);
    input.blur();
    await waitFor(() => expect(hold.targets).toContain(0));
    await expectSpot(now, up, 'settling, start');
    hold.at(0.5);
    await expectSpot(now, half, 'settling, half way');
    hold.release();
    await expectSpot(now, rest, 'settling, end');
  } finally {
    hold.restore();
  }
}

/** What shows of `el`: its box, cut by every ancestor that clips. */
function visibleBox(el: HTMLElement) {
  let {left, right, top, bottom} = el.getBoundingClientRect();
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement) {
    if (getComputedStyle(up).overflowX === 'visible') continue;
    const clip = up.getBoundingClientRect();
    left = Math.max(left, clip.left);
    right = Math.min(right, clip.right);
    top = Math.max(top, clip.top);
    bottom = Math.min(bottom, clip.bottom);
  }
  return {left, right, top, bottom};
}

/**
 * The label of the field named `name`, longer than the field, never shows outside the column that holds the field while it
 * travels up and back, and shows whole where it ends. The springs are held at the start, on the way and a little past the end, where a spring overshoots.
 */
export async function expectLabelInsideField(root: HTMLElement, name: string, column: HTMLElement) {
  const input = within(root).getByRole('textbox', {name});
  const edge = column.getBoundingClientRect();
  const inside = async (what: string) => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); // react-native-web draws a held value a moment later
    const {left, right} = visibleBox(fieldLabel(root, name));
    await expect(left, `${what}: left edge`).toBeGreaterThanOrEqual(edge.left - 0.5);
    await expect(right, `${what}: right edge`).toBeLessThanOrEqual(edge.right + 0.5);
    await expect(right - left, `${what}: still drawn`).toBeGreaterThan(edge.width / 3);
  };
  const hold = holdSprings(Animated);
  try {
    for (const [way, move, target] of [['floating', () => userEvent.click(input), 1], ['settling', async () => input.blur(), 0]] as const) {
      hold.at(0);
      await move();
      await waitFor(() => expect(hold.targets).toContain(target));
      for (const point of [0, 0.25, 0.5, 0.75, 1.02]) {
        hold.at(point);
        await inside(`${way} at ${point}`);
      }
      hold.release();
      await inside(`${way}, end`);
      const label = fieldLabel(root, name);
      const [shown, whole] = [visibleBox(label), label.getBoundingClientRect()];
      for (const side of ['left', 'right', 'top', 'bottom'] as const) {
        await expect(Math.abs(shown[side] - whole[side]), `${way}, end: nothing cut at the ${side}`).toBeLessThanOrEqual(0.5);
      }
    }
  } finally {
    hold.restore();
  }
}

/** Reduced motion: both places at once, each at half strength at half time, and nothing is transformed. */
export async function expectLabelCrossfade(root: HTMLElement, name: string) {
  const input = within(root).getByRole('textbox', {name});
  const before = drawn(fieldLabel(root, name));
  const ink = getComputedStyle(fieldLabel(root, name)).color;
  const hold = holdSprings(Animated, 0.5);
  try {
    await userEvent.click(input);
    await waitFor(() => expect(hold.targets).toContain(1));
    const shown = fieldLabel(root, name);
    const leaving = within(root).getAllByText(name).find((el) => el !== shown)!;
    await waitFor(() => expect(getComputedStyle(shown).opacity).toBe('0.5'));
    await expect(getComputedStyle(leaving).opacity).toBe('0.5');
    await expect(getComputedStyle(shown.closest('[dir]')!.parentElement!).transform).toBe('none');
    await expectSpot(() => drawn(leaving), before, 'the outgoing label');
    await expect(drawn(shown).middle).toBeLessThan(before.middle - 4);
    const half = getComputedStyle(shown).color;
    hold.release();
    await waitFor(() => expect(getComputedStyle(shown).opacity).toBe('1'));
    await expect(getComputedStyle(leaving).opacity).toBe('0');
    await expect([ink, getComputedStyle(shown).color]).not.toContain(half);
  } finally {
    hold.restore();
  }
}
