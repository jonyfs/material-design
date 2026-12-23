import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {expectHydrates} from '../../testing/expectHydrates';
import {DayTape} from './DayTape';
import type {DayTapeSpan} from './dayTapeCore';

/* A Wednesday in Sao Paulo (UTC-3), written with its offset, so the tape is the same on every machine. */
const at = (time: string) => `2026-12-23T${time}:00-03:00`;
const clock = (time: string) => () => Date.parse(at(time));
const span = (start: string, end: string, state: DayTapeSpan['state']): DayTapeSpan => ({start: at(start), end: at(end), state});

const DAY: DayTapeSpan[] = [
  span('09:00', '09:45', 'done'), span('09:45', '10:15', 'done'), span('10:30', '11:20', 'next'), span('11:20', '12:00', 'booked'),
  span('12:00', '13:00', 'break'), span('13:00', '14:00', 'booked'), span('14:00', '15:00', 'free'), span('15:00', '15:50', 'booked'),
  span('16:00', '16:30', 'booked'), span('17:00', '18:30', 'booked'),
];

const meta = {
  title: 'Charts/DayTape',
  tags: ['autodocs'],
  component: DayTape,
  args: {start: at('09:00'), end: at('19:00'), spans: DAY, timeZone: 'America/Sao_Paulo', locale: 'en-US', now: clock('10:18')},
  argTypes: {
    tone: {control: 'inline-radio', options: ['surface', 'inverse']},
    showNow: {control: 'boolean'},
    timeZone: {control: 'text'},
    locale: {control: 'text'},
    spans: {control: 'object'},
  },
} satisfies Meta<typeof DayTape>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (n: Element) => n.getBoundingClientRect();
const parts = (root: HTMLElement, name: string) => [...root.querySelectorAll<HTMLElement>(`[data-testid="tape-${name}"]`)];

/** One part per span, where its hours are, and one sentence for a screen reader. */
export const Default: Story = {
  play: async ({canvas, canvasElement, step}) => {
    const tape = canvas.getByRole('img');
    await step('the sentence says what the drawing shows', async () => {
      await expect(tape).toHaveAccessibleName('Day from 9:00 AM to 7:00 PM: 2 done, next from 10:30 AM to 11:20 AM, 5 more booked, '
        + 'break from 12:00 PM to 1:00 PM, free from 2:00 PM to 3:00 PM. Now 10:18 AM.');
      await expect(canvas.queryAllByRole('button')).toHaveLength(0);
    });
    await step('to scale', async () => {
      const t = box(tape), gap = box(parts(canvasElement, 'free')[0]!), now = box(parts(canvasElement, 'now')[0]!);
      await expect(gap.width / t.width).toBeCloseTo(0.1, 2);
      await expect((gap.left - t.left) / t.width).toBeCloseTo(0.5, 2);
      await expect((now.left + now.width / 2 - t.left) / t.width).toBeCloseTo(78 / 600, 2);
      await expect(parts(canvasElement, 'booked')).toHaveLength(5);
    });
  },
};

/** The one under way fills the height of the tape, and the now line is inside it. */
export const InProgress: Story = {
  args: {
    now: clock('10:47'),
    spans: DAY.map((s) => (s.state === 'next' ? {...s, state: 'current'} : s.start === at('11:20') ? {...s, state: 'next'} : s)),
  },
  play: async ({canvas, canvasElement}) => {
    await expect(canvas.getByRole('img').getAttribute('aria-label')).toContain('in progress from 10:30 AM to 11:20 AM, next from 11:20 AM');
    const heightOf = (name: string) => box(parts(canvasElement, name)[0]!.firstElementChild!).height;
    await expect(new Set(['current', 'next', 'done', 'free'].map(heightOf)).size).toBe(4);
  },
};

/** Before opening and after closing there is no line, and the sentence says no time. */
export const BeforeOpening: Story = {
  args: {now: clock('08:10')},
  play: async ({canvas, canvasElement}) => {
    await expect(parts(canvasElement, 'now')).toHaveLength(0);
    await expect(canvas.getByRole('img').getAttribute('aria-label')).not.toContain('Now');
  },
};

export const WithoutNow: Story = {args: {showNow: false}};

/** Nothing booked yet: the scale alone. */
export const NothingBooked: Story = {
  args: {spans: []},
  play: async ({canvas}) => { await expect(canvas.getByRole('img')).toHaveAccessibleName('Day from 9:00 AM to 7:00 PM. Now 10:18 AM.'); },
};

/** A closed day has no length, so nothing is drawn. */
export const Closed: Story = {
  args: {end: at('09:00')},
  play: async ({canvas}) => { await expect(canvas.queryByRole('img')).toBeNull(); },
};

/** Forty spans of 15 minutes in 288 dp: each one keeps a width that can be seen. */
export const QuarterHours: Story = {
  args: {
    spans: Array.from({length: 40}, (_, i) => ({
      start: Date.parse(at('09:00')) + i * 900_000, end: Date.parse(at('09:00')) + (i + 1) * 900_000,
      state: (['done', 'booked', 'free', 'booked'] as const)[i % 4]!,
    })),
  },
  decorators: [(Story) => <View style={{width: 288}}><Story /></View>],
  play: async ({canvasElement}) => {
    for (const p of [...parts(canvasElement, 'done'), ...parts(canvasElement, 'booked')]) await expect(box(p.firstElementChild!).width).toBeGreaterThanOrEqual(3);
  },
};

function OnInverse({children}: {children: React.ReactNode}) {
  const {colors, shape} = useTheme();
  return <View style={{backgroundColor: colors.inverseSurface, borderRadius: shape.extraLarge, padding: 20}}>{children}</View>;
}

/** `tone="inverse"` draws with the inverse roles, for a tape inside a highlight on `inverseSurface`. */
export const InverseSurface: Story = {args: {tone: 'inverse'}, decorators: [(Story) => <OnInverse><Story /></OnInverse>]};
export const InverseSurfaceDark: Story = {...InverseSurface, globals: {mode: 'dark'}};
export const Dark: Story = {globals: {mode: 'dark'}};
export const HighContrast: Story = {globals: {contrast: 'high'}};
export const HighContrastDark: Story = {globals: {contrast: 'high', mode: 'dark'}};

/** The day runs from the right, and so do the hours. */
export const RightToLeft: Story = {
  globals: {direction: 'rtl'},
  play: async ({canvas, canvasElement}) => {
    const t = box(canvas.getByRole('img')), first = box(parts(canvasElement, 'done')[0]!);
    await expect(t.right - first.right).toBeLessThan(2);
    await expect(box(canvas.getByText('9 AM')).right).toBeCloseTo(t.right, 0);
    await expect(box(canvas.getByText('7 PM')).left).toBeCloseTo(t.left, 0);
  },
};

/** Every word is the caller's, and so is the way a time is written: "9h" on the scale, "9h00" in the sentence. */
export const CustomWords: Story = {
  args: {
    locale: 'en-GB',
    formatTime: (ms, where) => {
      const [h, m] = new Intl.DateTimeFormat('en-GB', {hour: 'numeric', minute: '2-digit', timeZone: 'America/Sao_Paulo'}).format(ms).split(':');
      return where === 'scale' && m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`;
    },
    labels: {
      day: (a, b) => `Shop open ${a} until ${b}`, done: (n) => `${n} finished`, next: (a) => `then ${a}`, booked: (n) => `${n} to come`,
      break: (a, b) => `closed ${a} until ${b}`, free: (a, b) => `room ${a} until ${b}`, now: (t) => `It is ${t}`,
    },
  },
  play: async ({canvas}) => {
    await expect(canvas.getByText('9h')).toBeVisible();
    await expect(canvas.getByRole('img')).toHaveAccessibleName('Shop open 9h00 until 19h00: 2 finished, then 10h30, 5 to come, '
      + 'closed 12h00 until 13h00, room 14h00 until 15h00. It is 10h18.');
  },
};

/** The hours that fit are the hours that show: no two labels touch, from 240 dp up, also with text at twice the size. */
const hoursKeepApart: Story['play'] = async ({canvas}) => {
  const tape = canvas.getByRole('img');
  await waitFor(async () => {
    const labels = within(tape).getAllByText(/[AP]M$/).map(box).sort((a, b) => a.left - b.left);
    await expect(labels.length).toBeGreaterThan(1);
    await expect(labels[0]!.left).toBeGreaterThanOrEqual(box(tape).left - 0.5);
    await expect(labels.at(-1)!.right).toBeLessThanOrEqual(box(tape).right + 0.5);
    for (let i = 1; i < labels.length; i++) await expect(labels[i]!.left).toBeGreaterThanOrEqual(labels[i - 1]!.right);
  });
};
export const Narrow: Story = {decorators: [(Story) => <View style={{width: 240}}><Story /></View>], play: hoursKeepApart};
/** Opening and closing off the hour have the widest labels. */
export const OffTheHour: Story = {
  args: {start: '2026-12-23T10:30:00-03:00', end: '2026-12-23T19:30:00-03:00'},
  decorators: [(Story) => <View style={{width: 343}}><Story /></View>], play: hoursKeepApart,
};
/** Here the page is zoomed. A device grows the text alone, which the unit tests cover with twice the room for each hour. */
export const LargeText: Story = {globals: {textScale: '2'}, decorators: Narrow.decorators!, play: hoursKeepApart};

/** The server knows neither the reader's clock nor the width: its markup has every span and no now line, and it hydrates. */
export const ServerMarkup: Story = {
  play: async ({args, step}) => {
    const {container, markup, unmount} = await expectHydrates(<DayTape {...args} now={clock('10:00')} />, <DayTape {...args} now={clock('15:30')} />);
    try {
      await step('the markup already has the day', async () => {
        await expect(markup.match(/tape-booked/g)).toHaveLength(5);
        await expect(markup).not.toContain('tape-now');
      });
      await step('the browser adds the line at its own time', async () => {
        await waitFor(() => expect(parts(container, 'now')).toHaveLength(1));
        await expect(within(container).getByRole('img').getAttribute('aria-label')).toContain('Now 3:30 PM');
      });
    } finally { unmount(); }
  },
};
