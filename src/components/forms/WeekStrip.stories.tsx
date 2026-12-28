import React from 'react';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expectHitTarget, expectNoStolenPresses} from '../../testing/expectHitTarget';
import {rtlDirOnly} from '../../testing/rtlFrames';
import {View} from '../../rn';
import {WeekStrip, type WeekStripDay} from './WeekStrip';

const days: WeekStripDay[] = [
  {date: '2030-01-14', availability: 'open'},
  {date: '2030-01-15', availability: 'few'},
  {date: '2030-01-16', availability: 'full'},
  {date: '2030-01-17', availability: 'open'},
  {date: '2030-01-18', availability: 'open'},
  {date: '2030-01-19', availability: 'few'},
  {date: '2030-01-20', availability: 'closed'},
  {date: '2030-01-21', availability: 'open'},
];

const meta = {
  title: 'Forms/WeekStrip',
  tags: ['autodocs'],
  component: WeekStrip,
  args: {days, locale: 'en-US'},
  argTypes: {
    locale: {control: 'select', options: ['en-US', 'en-GB', 'pt-BR']},
    layout: {control: 'radio', options: ['scroll', 'fit']},
  },
  render: (args) => {
    const [sel, setSel] = React.useState<string | undefined>(args.selected);
    React.useEffect(() => setSel(args.selected), [args.selected]);
    return <WeekStrip {...args} selected={sel} onSelect={setSel} />;
  },
} satisfies Meta<typeof WeekStrip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** A closed day follows the M3 disabled tones with no root opacity (#210): weekday and date are on-surface at 38%. */
export const Closed: Story = {
  decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const closed = await within(canvasElement).findByRole('radio', {name: /closed/});
    const {content} = await expectDisabledTones(closed, {content: 2});
    for (const n of content) await expect(getComputedStyle(n).color).toBe(toneOf(canvasElement, 'onSurface'));
  },
};
export const Preselected: Story = {args: {selected: '2030-01-17'}};
export const Portuguese: Story = {args: {locale: 'pt-BR'}};
export const AllOpen: Story = {args: {days: days.map((d) => ({...d, availability: 'open' as const}))}};

/** Web: the chosen day publishes aria-checked (a radio, one choice). Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaChecked: Story = {
  args: {selected: '2030-01-17'},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="radio"][aria-checked="true"]')).not.toBeNull());
    await expect(canvasElement.querySelector('[role="radio"][aria-checked="false"]')).not.toBeNull();
  },
};

/** One choice from a row of days is a radiogroup with roving focus, like SegmentedList (#206): one tab stop (the
 *  chosen day), arrows move focus and select, a closed day is skipped, Space selects. */
export const RovingFocus: Story = {
  args: {selected: '2030-01-18'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(await c.findByRole('radiogroup')).toBeTruthy();
    const days = c.getAllByRole('radio');
    const stops = () => days.filter((d) => d.getAttribute('tabindex') === '0');
    await expect(stops()).toHaveLength(1);
    await expect(stops()[0]).toHaveAttribute('aria-checked', 'true');
    (document.activeElement as HTMLElement | null)?.blur();
    await userEvent.tab();
    await expect(days[4]).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(days[5]).toHaveFocus();
    await waitFor(() => expect(days[5]).toHaveAttribute('aria-checked', 'true'));
    /* Sunday the 20th is closed: ArrowRight skips it. */
    await userEvent.keyboard('{ArrowRight}');
    await expect(days[7]).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect(days[4]).toHaveFocus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(days[4]).toHaveAttribute('aria-checked', 'true'));
    await expect(stops()).toEqual([days[4]]);
  },
};

/** A pointer (or script) focus on a closed day does not take the group's tab stop away: the closed day is skipped,
 *  so the chosen day stays the one tab stop and Tab still reaches the strip. */
export const ClosedDayFocus: Story = {
  args: {selected: '2030-01-18'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const days = c.getAllByRole('radio');
    const stops = () => days.filter((d) => d.getAttribute('tabindex') === '0');
    days[6]!.focus();
    await expect(days[6]).toHaveFocus();
    /* Let the focus handler's state update render before reading the tab stops. */
    await new Promise((r) => setTimeout(r, 50));
    await expect(stops()).toEqual([days[4]]);
  },
};

/** The radiogroup takes its accessible name from `accessibilityLabel`. */
export const Named: Story = {
  args: {accessibilityLabel: 'Appointment day'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('radiogroup', {name: 'Appointment day'})).toBeTruthy();
  },
};

/** Web: a day shows the shared hover, focus and pressed layer. */
export const StateLayers: Story = {
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: /15 January/}), {programmaticFocus: true}),
};
/** The chosen day shows it in the on-colour of its fill. */
export const StateLayersSelected: Story = {
  args: {selected: '2030-01-17'},
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: /17 January/}), {programmaticFocus: true}),
};

/** The row leaves room above and below for the focus ring, so it is drawn outside the item and replaces the browser outline. */
export const FocusRingOutside: Story = {
  play: async ({canvas}) => {
    const item = canvas.getByRole('radio', {name: /15 January/});
    await userEvent.keyboard('{Shift}');
    item.focus();
    await waitFor(() => expect(item.querySelector('[data-focus-ring]')).toHaveAttribute('data-focus-ring', 'outer-visible'));
  },
};

/** A short text under the number, drawn and part of the day's name. */
export const Captions: Story = {
  args: {days: days.map((d, i) => (d.availability === 'open' ? {...d, caption: `${i + 2} free`} : d))},
  play: async ({canvas}) => {
    const day = canvas.getByRole('radio', {name: 'Mon 14 January, 2 free'});
    await expect(within(day).getByText('2 free')).toBeVisible();
  },
};

const states: WeekStripDay[] = [
  {date: '2030-01-14', availability: 'open'},
  {date: '2030-01-15', availability: 'full'},
  {date: '2030-01-16', availability: 'none'},
  {date: '2030-01-17', availability: 'unknown'},
];

/** \"Nothing on offer\" and \"not loaded\" are told apart by the name and by the shape of the mark, chosen or not. */
export const NoneAndUnknown: Story = {
  args: {days: states},
  play: async ({canvas, userEvent}) => {
    const none = canvas.getByRole('radio', {name: 'Wed 16 January, nothing available'});
    const unknown = canvas.getByRole('radio', {name: 'Thu 17 January, availability unknown'});
    const shape = (day: HTMLElement) => {
      const mark = within(day).getByTestId('day-mark');
      const s = getComputedStyle(mark);
      return `${s.width}x${s.height} border ${s.borderTopWidth} filled ${s.backgroundColor !== 'rgba(0, 0, 0, 0)'}`;
    };
    const open = canvas.getByRole('radio', {name: 'Mon 14 January'});
    const full = canvas.getByRole('radio', {name: /fully booked/});
    for (const day of [none, unknown]) {
      for (const other of [open, full]) await expect(shape(day)).not.toBe(shape(other));
    }
    await expect(shape(none)).not.toBe(shape(unknown));
    const before = shape(unknown);
    await userEvent.click(unknown);
    await expect(unknown).toHaveAttribute('aria-checked', 'true');
    await expect(shape(unknown)).toBe(before);
  },
};

/** Every status word can be replaced; an undefined one keeps its default. */
export const Words: Story = {
  args: {
    days: [...states, {date: '2030-01-18', availability: 'few'}, {date: '2030-01-19', availability: 'closed'}],
    labels: {few: 'last places', full: 'sold out', closed: 'shut', none: 'no classes', unknown: undefined},
  },
  play: async ({canvas}) => {
    for (const name of [/sold out$/, /no classes$/, /availability unknown$/, /last places$/, /shut$/]) {
      await expect(canvas.getByRole('radio', {name})).toBeTruthy();
    }
  },
};

/** A closed day with `selectable` takes focus, arrows, Space, press and the chosen look, to show why it is closed. */
export const SelectableClosed: Story = {
  args: {days: days.map((d) => (d.availability === 'closed' ? {...d, selectable: true} : d)), selected: '2030-01-19'},
  play: async ({canvas, userEvent}) => {
    const all = canvas.getAllByRole('radio');
    const closed = canvas.getByRole('radio', {name: /closed/});
    await expect(closed).not.toHaveAttribute('aria-disabled', 'true');
    const fill = () => getComputedStyle(closed).backgroundColor;
    await expect(fill()).toBe('rgba(0, 0, 0, 0)');
    all[5]!.focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(closed).toHaveFocus();
    await waitFor(() => expect(closed).toHaveAttribute('aria-checked', 'true'));
    await expect(fill()).not.toBe('rgba(0, 0, 0, 0)');
    await userEvent.click(all[0]!);
    await waitFor(() => expect(closed).toHaveAttribute('aria-checked', 'false'));
    closed.focus();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(closed).toHaveAttribute('aria-checked', 'true'));
    await userEvent.click(all[0]!);
    await userEvent.click(closed);
    await waitFor(() => expect(closed).toHaveAttribute('aria-checked', 'true'));
  },
};

const week = days.slice(0, 7).map((d) => ({...d, caption: d.availability === 'open' ? '4 free' : undefined}));
/** A 320dp window less the story's 24dp of padding on each side. */
const narrow = (Story: React.ComponentType) => <View style={{width: 272}} testID="frame"><Story /></View>;

const expectAllInside = async (frame: HTMLElement, all: HTMLElement[]) => {
  const f = frame.getBoundingClientRect();
  await expect(all).toHaveLength(7);
  for (const day of all) {
    const d = day.getBoundingClientRect();
    await expect(d.left).toBeGreaterThanOrEqual(f.left - 0.5);
    await expect(d.right).toBeLessThanOrEqual(f.right + 0.5);
    for (const text of day.querySelectorAll<HTMLElement>('[dir="auto"]')) {
      const t = text.getBoundingClientRect();
      await expect(t.left, text.textContent ?? '').toBeGreaterThanOrEqual(d.left - 0.5);
      await expect(t.right, text.textContent ?? '').toBeLessThanOrEqual(d.right + 0.5);
      await expect(text.scrollWidth).toBeLessThanOrEqual(text.clientWidth);
    }
  }
};

/** `layout=\"fit\"`: the days share the width. Seven are in view in a 320dp window, each at least 48dp tall; they are
 *  narrower than 48dp there, which seven days in 272dp cannot avoid. */
export const Fit: Story = {
  args: {days: week, layout: 'fit', selected: '2030-01-20'},
  decorators: [narrow],
  play: async ({canvas}) => {
    const all = canvas.getAllByRole('radio');
    await expectAllInside(canvas.getByTestId('frame'), all);
    for (const day of all.slice(0, 6)) expectHitTarget(day, {height: 48, width: 36});
    expectNoStolenPresses(canvas.getByTestId('frame'));
    await expect(new Set(all.map((d) => d.offsetTop)).size).toBe(1);
  },
};

/** With text at 200% the days wrap onto more rows instead of cutting it. The text is inflated here as a device's font
 *  scale would: each line doubles while the frame keeps its width. */
export const FitLargeText: Story = {
  args: {days: week, layout: 'fit'},
  decorators: [narrow],
  play: async ({canvas}) => {
    const frame = canvas.getByTestId('frame');
    for (const text of frame.querySelectorAll<HTMLElement>('[dir="auto"]')) {
      const s = getComputedStyle(text);
      const [size, line] = [parseFloat(s.fontSize), parseFloat(s.lineHeight)];
      text.style.fontSize = `${size * 2}px`;
      text.style.lineHeight = `${line * 2}px`;
    }
    const all = canvas.getAllByRole('radio');
    await expectAllInside(frame, all);
    await expect(new Set(all.map((d) => d.offsetTop)).size).toBeGreaterThan(1);
  },
};

const fortnight: WeekStripDay[] = Array.from({length: 14}, (_, i) => ({date: `2030-01-${String(14 + i)}`, availability: 'open'}));

/** The strip in a 272dp frame with a button that chooses the first day, to move `selected` from outside. */
const Chooser = (args: React.ComponentProps<typeof WeekStrip>) => {
  const [selected, setSelected] = React.useState(args.selected);
  React.useEffect(() => setSelected(args.selected), [args.selected]);
  return (
    <View style={{width: 272}}>
      <WeekStrip {...args} selected={selected} onSelect={setSelected} />
      <button onClick={() => setSelected('2030-01-14')}>First day</button>
      <button onClick={() => setSelected('2030-01-27')}>Last day</button>
    </View>
  );
};

const expectShown = async (canvasElement: HTMLElement, name: RegExp) => {
  const c = within(canvasElement);
  const box = c.getByRole('radiogroup');
  await waitFor(() => {
    const [d, b] = [c.getByRole('radio', {name}).getBoundingClientRect(), box.getBoundingClientRect()];
    expect(d.left).toBeGreaterThanOrEqual(b.left - 1);
    expect(d.right).toBeLessThanOrEqual(b.right + 1);
  });
};

/** The chosen day is brought into view on mount and when `selected` changes; the page does not move. */
export const ScrollsToSelected: Story = {
  args: {days: fortnight, selected: '2030-01-25'},
  render: Chooser,
  play: async ({canvasElement, canvas, userEvent}) => {
    await expectShown(canvasElement, /25 January/);
    await userEvent.click(canvas.getByRole('button', {name: 'First day'}));
    await expectShown(canvasElement, /14 January/);
    await userEvent.click(canvas.getByRole('button', {name: 'Last day'}));
    await expectShown(canvasElement, /27 January/);
    await expect(window.scrollX).toBe(0);
  },
};

export const ScrollsToSelectedRtl: Story = {...ScrollsToSelected, decorators: [rtlDirOnly]};

/** A later choice scrolls to the day; `behavior` is what the strip asks the browser for. */
const expectBehavior = (behavior: ScrollBehavior): Story['play'] => async ({canvas, userEvent}) => {
  const box = canvas.getByRole('radiogroup');
  /* The strip reports its width a frame after it mounts; a choice made before that would be the mount. */
  await new Promise((r) => setTimeout(r, 200));
  const asked: (string | undefined)[] = [];
  const scroll = box.scroll.bind(box);
  box.scroll = ((o: ScrollToOptions) => { asked.push(o.behavior); scroll(o); }) as typeof box.scroll;
  await userEvent.click(canvas.getByRole('button', {name: 'Last day'}));
  await waitFor(() => expect(asked).toEqual([behavior]));
  await waitFor(() => expect(box.scrollLeft).toBeGreaterThan(0));
};

export const ScrollsSmoothly: Story = {args: {days: fortnight, selected: '2030-01-14'}, render: Chooser, play: expectBehavior('smooth')};

/** With nothing chosen on mount, the first choice is a change like any other: it scrolls, it does not jump. */
export const ScrollsToFirstChoice: Story = {args: {days: fortnight}, render: Chooser, play: expectBehavior('smooth')};

/** Under reduced motion the strip jumps: it asks for no smooth scroll. */
export const ScrollsWithoutMotion: Story = {
  args: {days: fortnight, selected: '2030-01-14'},
  globals: {motion: 'reduced'},
  render: Chooser,
  play: expectBehavior('auto'),
};

function DaysLater(args: React.ComponentProps<typeof WeekStrip>) {
  const [list, setList] = React.useState<WeekStripDay[]>([]);
  return (
    <View style={{width: 272, gap: 8}}>
      <WeekStrip {...args} days={list} />
      <button onClick={() => setList(fortnight)}>Load days</button>
      <button onClick={() => setList([])}>Clear days</button>
    </View>
  );
}

/** Days that arrive after the strip was laid out are how it opens: it jumps to the chosen day, also after a reload. */
export const DaysArriveLate: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {days: [], selected: '2030-01-27'},
  render: (args) => <DaysLater {...args} />,
  play: async ({canvas, userEvent}) => {
    const box = canvas.getByRole('radiogroup');
    await new Promise((r) => setTimeout(r, 200));
    const asked: (string | undefined)[] = [];
    const scroll = box.scroll.bind(box);
    box.scroll = ((o: ScrollToOptions) => { asked.push(o.behavior); scroll(o); }) as typeof box.scroll;
    await userEvent.click(canvas.getByRole('button', {name: 'Load days'}));
    await waitFor(() => expect(asked).toEqual(['auto']));
    await userEvent.click(canvas.getByRole('button', {name: 'Clear days'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Load days'}));
    await waitFor(() => expect(asked).toEqual(['auto', 'auto']));
  },
};

/* Lets a play test close a day without clicking anything, which would move the focus by itself. */
let closeDay: (date: string) => void;
/** A focused day that closes hands the tab stop to the chosen day, and the arrows still leave it. */
export const FocusedDayCloses: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {selected: '2030-01-14'},
  render: (args) => {
    const [closed, setClosed] = React.useState<string>();
    const [sel, setSel] = React.useState(args.selected);
    closeDay = setClosed;
    return <WeekStrip {...args} selected={sel} onSelect={setSel} days={days.map((d) => (d.date === closed ? {...d, availability: 'closed' as const} : d))} />;
  },
  play: async ({canvas, userEvent}) => {
    const radios = canvas.getAllByRole('radio');
    radios[4]!.focus();
    closeDay('2030-01-18');
    await waitFor(() => expect(radios[4]).toHaveAttribute('aria-disabled', 'true'));
    await expect(radios.filter((r) => r.getAttribute('tabindex') === '0')).toEqual([radios[0]]);
    await userEvent.keyboard('{ArrowRight}');
    await expect(radios[5]).toHaveFocus();
    await expect(radios[5]).toHaveAttribute('aria-checked', 'true');
  },
};
