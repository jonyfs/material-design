import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Rating} from './Rating';
import {within, expect, fn, waitFor, userEvent} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {rtlDirOnly, rtlDirAndFlag} from '../../testing/rtlFrames';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {View} from '../../rn';
import {cssContrast} from '../../testing/expectIconOnPill';

const meta = {
  title: 'Forms/Rating',
  component: Rating,
  tags: ['autodocs'],
  args: {value: 3, max: 5, size: 24, label: 'Rating'},
  argTypes: {value: {control: {type: 'range', min: 0, max: 10, step: 0.5}}, max: {control: 'number'}, size: {control: 'number'}, readOnly: {control: 'boolean'}, label: {control: 'text'}, locale: {control: 'select', options: ['en-US', 'pt-BR', 'de-DE'], if: {arg: 'readOnly', truthy: true}}, labels: {control: false}},
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? 0);
    React.useEffect(() => setV(args.value ?? 0), [args.value]);
    return <Rating {...args} value={v} onChange={setV} />;
  },
};
export const ReadOnly: Story = {args: {value: 4.5, readOnly: true}};
/** Unfilled stars are non-text graphics and need 3:1 against the surface (outlineVariant gave 1.6:1 light, 2.0:1 dark). */
const unfilledContrast: Story['play'] = async ({canvasElement}) => {
  const stars = await waitFor(() => {
    const found = [...canvasElement.querySelectorAll<HTMLElement>('*')].filter((n) => n.children.length === 0 && n.textContent === 'star' && getComputedStyle(n).fontFamily.includes('Symbols'));
    expect(found.length).toBeGreaterThan(0);
    return found;
  });
  const unfilled = stars[stars.length - 1];
  let bg: HTMLElement | null = unfilled;
  while (bg && getComputedStyle(bg).backgroundColor === 'rgba(0, 0, 0, 0)') bg = bg.parentElement;
  expect(cssContrast(getComputedStyle(unfilled).color, getComputedStyle(bg!).backgroundColor)).toBeGreaterThanOrEqual(3);
};
export const UnfilledContrastLight: Story = {args: {value: 1, readOnly: true}, play: unfilledContrast};
export const UnfilledContrastDark: Story = {args: {value: 1, readOnly: true}, globals: {mode: 'dark'}, play: unfilledContrast};
export const ReadOnlyWithCount: Story = {args: {value: 4.3, count: 128, readOnly: true}};
export const Large: Story = {args: {value: 4, size: 40, readOnly: true}};
export const TenStars: Story = {args: {value: 7, max: 10, readOnly: true}};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** A star reaches 48dp tall; sideways reach is capped at 1dp so neighbouring stars never overlap. Measured with real hit tests (web). */
export const HitTarget: Story = {
  render: (args) => <Rating {...args} onChange={() => {}} />,
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('radio', {name: '3 of 5 stars'})), {height: 48, width: 26});
  },
};
export const HitTarget200: Story = {
  render: (args) => <Rating {...args} onChange={() => {}} />,
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('radio', {name: '3 of 5 stars'})), {height: 48, width: 26});
  },
};

/** Web: each star radio publishes aria-checked. Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaChecked: Story = {
  args: {readOnly: false, value: 3},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-checked="true"]')).not.toBeNull());
    await expect(canvasElement.querySelector('[aria-checked="false"]')).not.toBeNull();
  },
};

const ratingBox = (v: number, onChange: (n: number) => void) => <Rating value={v} max={5} label="Rating" onChange={onChange} />;
const Controlled = ({start}: {start: number}) => { const [v, setV] = React.useState(start); return ratingBox(v, setV); };
const stars = (root: HTMLElement) => within(root).getAllByRole('radio');
const starAt = (root: HTMLElement, i: number): HTMLElement => {
  const found = stars(root)[i];
  if (!found) throw new Error('No star at index ' + i);
  return found;
};
/* A filled star takes the tertiary colour and an empty one the outline colour; the first star is always filled (the value never drops below 1). */
const glyphColor = (st: HTMLElement) => {
  const glyph = [...st.querySelectorAll<HTMLElement>('*')].find((n) => n.children.length === 0 && n.textContent === 'star');
  return glyph ? getComputedStyle(glyph).color : '';
};
const filledStars = (root: HTMLElement) => stars(root).filter((st) => glyphColor(st) === glyphColor(starAt(root, 0)));
/** The filled stars must be the ones at the start edge: the three leftmost in LTR, the three rightmost when the row mirrors. */
const expectFilledAtStart = async (root: HTMLElement, count: number, rtl: boolean) => {
  await waitFor(() => expect(filledStars(root).length).toBe(count));
  const lefts = (list: HTMLElement[]) => list.map((st) => st.getBoundingClientRect().left);
  const filled = lefts(filledStars(root)), rest = lefts(stars(root).filter((st) => !filledStars(root).includes(st)));
  await expect(rtl ? Math.min(...filled) > Math.max(...rest) : Math.max(...filled) < Math.min(...rest)).toBe(true);
};
const checkedCount = (root: HTMLElement) => stars(root).findIndex((s) => s.getAttribute('aria-checked') === 'true') + 1;
/**
 * LTR: the first star is on the left, so ArrowRight goes up (toward the last star) and ArrowLeft goes down.
 */
export const KeyboardLtr: Story = {
  render: () => <Controlled start={3} />,
  play: async ({canvasElement}) => {
    starAt(canvasElement, 2).focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(checkedCount(canvasElement)).toBe(4));
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await waitFor(() => expect(checkedCount(canvasElement)).toBe(2));
    await expectFilledAtStart(canvasElement, 2, false);
  },
};
/* Decision: the row mirrors in RTL (the first star is on the right), so the arrows follow the visual direction:
   ArrowRight moves toward the first star and lowers the value; ArrowLeft raises it. */
const rtlRatingPlay: Story['play'] = async ({canvasElement}) => {
  await expect(starAt(canvasElement, 0).getBoundingClientRect().left).toBeGreaterThan(starAt(canvasElement, 4).getBoundingClientRect().left);
  await expectFilledAtStart(canvasElement, 3, true);
  starAt(canvasElement, 2).focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(checkedCount(canvasElement)).toBe(2));
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  await waitFor(() => expect(checkedCount(canvasElement)).toBe(4));
  await expectFilledAtStart(canvasElement, 4, true);
};
/** `dir="rtl"` without the React Native flag. */
export const KeyboardRtlDirOnly: Story = {render: () => <Controlled start={3} />, decorators: [rtlDirOnly], play: rtlRatingPlay};
/** `dir="rtl"` with the flag on. */
export const KeyboardRtlDirAndFlag: Story = {render: () => <Controlled start={3} />, decorators: [rtlDirAndFlag], play: rtlRatingPlay};

/** Web: each star of an interactive rating shows hover, keyboard focus with the ring, and pressed in a 40dp circle. */
export const StateLayers: Story = {
  render: (args) => <Rating {...args} onChange={() => {}} />,
  args: {readOnly: false, value: 3},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await expectStateLayers(canvas.getByRole('radio', {name: '3 of 5 stars'}), {radius: 20});
    /* A roving group (#234): Tab enters on the checked star, so the 5th star is reached by focus, not by Tab. */
    await expectStateLayers(canvas.getByRole('radio', {name: '5 of 5 stars'}), {radius: 20, programmaticFocus: true});
  },
};

/** The same checks in dark mode: the ring is read against the dark surface and must still reach 3:1. */
export const StateLayersDark: Story = {...StateLayers, globals: {mode: 'dark'}};

/** Roving tabindex (#234): the group is one tab stop, the checked star, and the arrows move focus with the value. */
export const RovingFocus: Story = {
  render: () => <Controlled start={3} />,
  play: async ({canvasElement}) => {
    const all = stars(canvasElement);
    await expect(all.filter((s) => s.getAttribute('tabindex') === '0')).toEqual([all[2]]);
    await userEvent.tab();
    await expect(all[2]).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(checkedCount(canvasElement)).toBe(4));
    await expect(all[3]).toHaveFocus();
    await expect(all.filter((s) => s.getAttribute('tabindex') === '0')).toEqual([all[3]]);
  },
};

/** Focus follows the value the parent confirms, not the key: a parent that keeps the value (here, one that ignores
 *  `onChange`) keeps focus on the checked star, the group's only tab stop. */
export const FocusWaitsForValue: Story = {
  render: () => <Rating value={3} onChange={() => {}} />,
  play: async ({canvasElement}) => {
    const all = stars(canvasElement);
    all[2]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    await new Promise((r) => setTimeout(r, 50));
    await expect(all[2]).toHaveFocus();
    await expect(all.filter((s) => s.getAttribute('tabindex') === '0')).toEqual([all[2]]);
  },
};

/** Without `label`, a display is named by its score alone. */
export const DefaultNames: Story = {
  render: () => (<><Rating value={4.5} /><Rating value={4} count={212} /></>),
  play: async ({canvas}) => {
    await expect(canvas.getByRole('img', {name: '4.5 out of 5'})).toBeInTheDocument();
    await expect(canvas.getByRole('img', {name: '4 out of 5, 212 reviews'})).toBeInTheDocument();
    await expect(canvas.getByText('4.0 · 212')).toBeInTheDocument();
  },
};

/** A display says what was rated before the score. */
export const ReadOnlyLabel: Story = {
  render: () => <Rating value={4.5} label="Neighbourhood rating" />,
  play: async ({canvas}) => {
    const display = canvas.getByRole('img', {name: 'Neighbourhood rating, 4.5 out of 5'});
    await expect(display).not.toHaveAttribute('tabindex');
  },
};

/** `locale` formats the score and `labels` replaces the built-in sentences. The other words here are placeholders for a translation. */
export const Localized: Story = {
  render: () => (<>
    <Rating value={3.9} count={212} label="Score" locale="pt-BR" labels={{value: (v, max, count) => `[${v} / ${max} / ${count}]`}} />
    <Rating value={3} onChange={() => {}} label="Score" labels={{star: (n, max) => `[star ${n} / ${max}]`}} />
  </>),
  play: async ({canvas}) => {
    await expect(canvas.getByRole('img', {name: 'Score, [3,9 / 5 / 212]'})).toBeInTheDocument();
    await expect(canvas.getByText('3,9 · 212')).toBeInTheDocument();
    await expect(canvas.getByRole('radio', {name: '[star 3 / 5]'})).toBeInTheDocument();
  },
};

/* Lets a play test set the value without clicking anything, which would move the focus by itself. */
let setOutside: (v: number) => void;
const Refusing = ({start}: {start: number}) => {
  const [v, setV] = React.useState(start);
  setOutside = setV;
  return ratingBox(v, () => {});
};

/** After an arrow the parent refused, a later change from outside does not pull the focus along. */
export const RefusedArrowThenOutsideChange: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  render: () => <Refusing start={3} />,
  play: async ({canvasElement}) => {
    starAt(canvasElement, 2).focus();
    await userEvent.keyboard('{ArrowRight}');
    setOutside(1);
    await waitFor(() => expect(checkedCount(canvasElement)).toBe(1));
    await expect(starAt(canvasElement, 2)).toHaveFocus();
  },
};

const Toggling = () => {
  const [v, setV] = React.useState(5);
  return ratingBox(v, (n) => setV(n === v ? 0 : n));
};

/** A parent may answer with another score (here the same one again clears it): focus still follows to the tab stop. */
export const AdjustedScoreKeepsFocus: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  render: () => <Toggling />,
  play: async ({canvasElement}) => {
    starAt(canvasElement, 4).focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(checkedCount(canvasElement)).toBe(0));
    await expect(starAt(canvasElement, 0)).toHaveFocus();
  },
};

/* A parent that clears on the score it already has, as the Homes and HR apps do. */
const Clearing = ({start, onAsk}: {start: number; onAsk?: (n: number) => void}) => {
  const [v, setV] = React.useState(start);
  return ratingBox(v, (n) => { onAsk?.(n); setV(n === v ? 0 : n); });
};
const expectFocusOnTabStop = async (root: HTMLElement, i: number) => {
  await waitFor(() => expect(starAt(root, i)).toHaveFocus());
  await expect(stars(root).filter((s) => s.getAttribute('tabindex') === '0')).toEqual([starAt(root, i)]);
};
/** Picks the checked star again, which clears the score: focus follows to the tab stop, the first star. */
const clearBy = (activate: (star: HTMLElement) => Promise<void>, start: number): Story => ({
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  render: () => <Clearing start={start} />,
  play: async ({canvasElement}) => {
    await activate(starAt(canvasElement, start - 1));
    await waitFor(() => expect(checkedCount(canvasElement)).toBe(0));
    await expectFocusOnTabStop(canvasElement, 0);
  },
});
const byKey = (key: string) => async (star: HTMLElement) => { star.focus(); await userEvent.keyboard(key); };
export const ClearByClickKeepsFocus: Story = clearBy((star) => userEvent.click(star), 5);
export const ClearMiddleScoreByClickKeepsFocus: Story = clearBy((star) => userEvent.click(star), 3);
export const ClearByEnterKeepsFocus: Story = clearBy(byKey('{Enter}'), 5);
export const ClearBySpaceKeepsFocus: Story = clearBy(byKey(' '), 5);

/** A radio answers Space, once, and so does a rating with no score yet. Enter also asks once. */
export const SpaceSelects: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {value: 0, onChange: fn()},
  render: (args) => <Rating value={0} onChange={args.onChange!} />,
  play: async ({canvasElement, args}) => {
    starAt(canvasElement, 0).focus();
    await userEvent.keyboard(' ');
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenLastCalledWith(1);
    starAt(canvasElement, 2).focus();
    await userEvent.keyboard(' ');
    await expect(args.onChange).toHaveBeenCalledTimes(2);
    await expect(args.onChange).toHaveBeenLastCalledWith(3);
    await userEvent.keyboard('{Enter}');
    await expect(args.onChange).toHaveBeenCalledTimes(3);
  },
};

/** A held Space asks once and never scrolls the page, repeats included. */
export const HeldSpace: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {onChange: fn()},
  render: (args) => <Clearing start={5} onAsk={args.onChange!} />,
  play: async ({canvasElement, args}) => {
    starAt(canvasElement, 4).focus();
    const press = (repeat: boolean) => {
      const event = new KeyboardEvent('keydown', {key: ' ', repeat, bubbles: true, cancelable: true});
      document.activeElement!.dispatchEvent(event);
      return event.defaultPrevented;
    };
    await expect(press(false)).toBe(true);
    await expectFocusOnTabStop(canvasElement, 0);
    await expect(press(true)).toBe(true);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

let outside: HTMLButtonElement | null = null;
const ClearingAndLeaving = () => {
  const [v, setV] = React.useState(5);
  return (<>
    {ratingBox(v, () => { setV(0); outside?.focus(); })}
    <button ref={(el) => { outside = el; }}>Next field</button>
  </>);
};
/** Focus that left the group is not pulled back by the answer to a press. */
export const ClearDoesNotStealFocus: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  render: () => <ClearingAndLeaving />,
  play: async ({canvas, canvasElement}) => {
    await userEvent.click(starAt(canvasElement, 4));
    await waitFor(() => expect(checkedCount(canvasElement)).toBe(0));
    await expect(canvas.getByRole('button', {name: 'Next field'})).toHaveFocus();
  },
};

/** 4.35 reads the same with and without `locale`, spoken and visible. */
export const ScoreRounding: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {value: 4.35, count: 12, readOnly: true},
  render: (args) => (
    <View style={{gap: 8}}>
      <Rating {...args} label="Plain" />
      <Rating {...args} label="Tagged" locale="en-US" />
    </View>
  ),
  play: async ({canvas}) => {
    await expect(canvas.getByRole('img', {name: 'Plain, 4.4 out of 5, 12 reviews'})).toBeVisible();
    await expect(canvas.getByRole('img', {name: 'Tagged, 4.4 out of 5, 12 reviews'})).toBeVisible();
    await expect(canvas.getAllByText('4.4 · 12')).toHaveLength(2);
  },
};

/** A `locale` that is not a BCP 47 tag, such as `pt_BR`, reads as English instead of throwing (#486). */
export const InvalidLocale: Story = {
  tags: ['!autodocs'],
  render: () => <Rating value={4.5} count={1200} locale="pt_BR" />,
  play: async ({canvas}) => {
    await expect(canvas.getByRole('img', {name: '4.5 out of 5, 1200 reviews'})).toBeInTheDocument();
  },
};

/** With a `locale` the visible count is grouped as that locale writes numbers (#486). */
export const LocalizedCount: Story = {
  tags: ['!autodocs'],
  render: () => <Rating value={4.3} count={1200} locale="de-DE" />,
  play: async ({canvas}) => {
    await expect(canvas.getByText('4,3 · 1.200')).toBeInTheDocument();
  },
};
