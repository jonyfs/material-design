import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {DatePicker, DateRangePicker} from './DatePicker';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {Rtl} from '../collections/StoryText';
import {Button} from '../buttons/Button';
import {View} from '../../rn';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expectHitTarget, expectNoStolenPresses} from '../../testing/expectHitTarget';
import {rtlDirOnly, rtlDirAndFlag} from '../../testing/rtlFrames';

const meta = {
  title: 'Expressive/DatePicker',
  tags: ['autodocs'],
  component: DatePicker,
  args: {value: '2026-06-15', month: 5, year: 2026, mode: 'calendar', locale: 'en-US', firstDayOfWeek: 0},
  argTypes: {
    mode: {control: 'select', options: ['calendar', 'input']},
    range: {control: 'boolean'},
    firstDayOfWeek: {control: 'select', options: [0, 1]},
    onChange: {action: 'change'},
    onCancel: {action: 'cancel'},
    onConfirm: {action: 'confirm'},
    onMonthChange: {action: 'month change'},
  },
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const InputMode: Story = {args: {mode: 'input'}};
/** Typed entry with the consumer's own field label, help text and error text; an impossible date calls `onInvalid`. */
export const InputInvalid: Story = {
  args: {
    mode: 'input',
    labels: {input: 'Departure date', inputPlaceholder: 'yyyy-mm-dd', inputSupporting: 'Use the format year-month-day', invalid: 'That day does not exist'},
    onInvalid: fn(),
  },
  play: async ({canvasElement, args, step}) => {
    const canvas = within(canvasElement);
    const field = canvas.getByLabelText('Departure date');
    await step('help text shows before anything is typed wrong', async () => {
      await expect(canvas.getByText('Use the format year-month-day')).toBeInTheDocument();
    });
    await step('an impossible date shows the consumer error and calls onInvalid', async () => {
      await userEvent.clear(field);
      await userEvent.type(field, '2026-02-30');
      await expect(canvas.getByText('That day does not exist')).toBeInTheDocument();
      await expect(args.onInvalid).toHaveBeenCalledWith('2026-02-30');
    });
  },
};
/** `error` and `errorText` let the app reject a date the picker cannot know is wrong. */
export const InputForcedError: Story = {
  args: {mode: 'input', value: '2026-06-10', error: true, errorText: 'That date is already booked'},
  play: async ({canvas}) => {
    await expect(canvas.getByText('That date is already booked')).toBeInTheDocument();
  },
};
/**
 * In a range, a typed start later than the end drops the end, as picking a later day does. The heading shows both ends,
 * so the end is seen to go in the keyboard entry mode too, where there is no grid (PR #498 N2).
 */
export const InputRangeStartPastEnd: Story = {
  tags: ['!autodocs'],
  args: {mode: 'input', range: true, value: '2026-06-10', rangeEnd: '2026-06-15', onChange: fn(), onConfirm: fn()},
  play: async ({canvas, args}) => {
    const field = canvas.getByLabelText('Date');
    const type = async (text: string) => { await userEvent.clear(field); await userEvent.type(field, text); };
    await expect(canvas.getByText('Wed, Jun 10 – Mon, Jun 15')).toBeVisible();
    for (const start of ['2026-06-12', '2026-06-15']) {
      await type(start);
      await expect(args.onChange).toHaveBeenLastCalledWith({start, end: '2026-06-15'});
    }
    await type('2026-06-20');
    await expect(args.onChange).toHaveBeenLastCalledWith({start: '2026-06-20', end: null});
    await expect(canvas.getByText('Sat, Jun 20')).toBeVisible();
    await expect(canvas.queryByText(/Jun 15/)).toBeNull();
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenLastCalledWith({start: '2026-06-20', end: null});
  },
};
export const MondayStart: Story = {args: {firstDayOfWeek: 1}};
export const Range: Story = {args: {range: true, value: '2026-06-10', rangeEnd: '2026-06-18'}};
export const RangeHelper: Story = {render: (args) => <DateRangePicker {...args} value="2026-06-10" rangeEnd="2026-06-18" />};
export const WeekendsDisabled: Story = {
  args: {
    isDayDisabled: (d: string) => {
      const w = new Date(d + 'T00:00:00').getDay();
      return w === 0 || w === 6 ? 'Weekends are not available' : null;
    },
  },
};
/** Day buttons are the only buttons whose name ends with a year ("Monday, November 30, 2026"). */
const dayButtons = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>('[role="button"]')).filter((b) => /\d{4}$/.test(b.getAttribute('aria-label') ?? ''));
const rowsOf = (els: HTMLElement[]) => {
  const rows = new Map<number, HTMLElement[]>();
  for (const el of els) {
    const top = Math.round(el.getBoundingClientRect().top);
    rows.set(top, [...(rows.get(top) ?? []), el]);
  }
  return [...rows.values()];
};
const weekdayLetters = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>('[aria-label="Choose a date"] div[dir="auto"]')).filter((e) => e.children.length === 0 && /^\p{L}$/u.test(e.textContent ?? ''));

/**
 * October 2026 starts on a Thursday, so the first date sits under the fifth weekday letter. A grid that
 * wrapped after six cells put every date under the wrong letter, and a weekday row that clipped hid the
 * seventh letter. The play test measures both rows.
 */
export const MonthStartsMidWeek: Story = {
  args: {value: '2026-10-15', month: 9, year: 2026},
  play: async ({canvasElement, step}) => {
    await step('the grid holds seven cells per full row', async () => {
      await waitFor(() => expect(rowsOf(dayButtons(canvasElement)).map((r) => r.length)).toEqual([3, 7, 7, 7, 7]));
    });
    await step('the seven weekday letters are inside the card', async () => {
      const box = (canvasElement.querySelector('[aria-label="Choose a date"]') as HTMLElement).getBoundingClientRect();
      const letters = weekdayLetters(canvasElement);
      await expect(letters.length).toBe(7);
      for (const l of letters) {
        const r = l.getBoundingClientRect();
        await expect(r.left).toBeGreaterThanOrEqual(box.left);
        await expect(r.right).toBeLessThanOrEqual(box.right);
      }
    });
    await step('Thursday the 1st is centred under the Thursday letter', async () => {
      const thursday = weekdayLetters(canvasElement)[4]!.getBoundingClientRect();
      const day = dayButtons(canvasElement).find((b) => b.getAttribute('aria-label')!.startsWith('Thursday, October 1,'))!.getBoundingClientRect();
      await expect(Math.abs(thursday.left + thursday.width / 2 - (day.left + day.width / 2))).toBeLessThan(1);
    });
    await step('a cell is a seventh of the row (48dp on a full 360dp card) and 44dp tall', async () => {
      const card = (canvasElement.querySelector('[aria-label="Choose a date"]') as HTMLElement).getBoundingClientRect();
      const d = dayButtons(canvasElement)[0]!.getBoundingClientRect();
      await expect(Math.abs(d.width - (card.width - 24) / 7)).toBeLessThan(0.5);
      await expect(Math.round(d.height)).toBe(44);
    });
  },
};
/** The date from the bug report: Monday 30 November 2026 belongs under the second weekday letter. */
export const LastDayOfMonth: Story = {
  args: {value: '2026-11-30', month: 10, year: 2026},
  play: async ({canvasElement}) => {
    const monday = weekdayLetters(canvasElement)[1]!.getBoundingClientRect();
    const day = dayButtons(canvasElement).find((b) => b.getAttribute('aria-label')!.startsWith('Monday, November 30,'))!.getBoundingClientRect();
    await expect(Math.abs(monday.left + monday.width / 2 - (day.left + day.width / 2))).toBeLessThan(1);
    await waitFor(() => expect(rowsOf(dayButtons(canvasElement)).map((r) => r.length)).toEqual([7, 7, 7, 7, 2]));
  },
};
/** August 2026 starts on a Saturday and spans six weeks. */
export const SixWeekMonth: Story = {
  args: {value: '2026-08-31', month: 7, year: 2026},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(rowsOf(dayButtons(canvasElement)).map((r) => r.length)).toEqual([1, 7, 7, 7, 7, 2]));
  },
};
/** Right to left: the weekday row and the grid mirror together and still hold seven columns. */
export const RightToLeftGrid: Story = {
  args: {value: '2026-11-30', month: 10, year: 2026, firstDayOfWeek: 1},
  render: (args) => <Rtl><DatePicker {...args} /></Rtl>,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(rowsOf(dayButtons(canvasElement)).map((r) => r.length)).toEqual([1, 7, 7, 7, 7, 1]));
  },
};
/** A 320dp-wide card: the cells are a share of the row, so seven still fit, from the first frame. */
export const NarrowCard: Story = {
  args: {value: '2026-10-15', month: 9, year: 2026},
  render: (args) => <div style={{width: 320}}><DatePicker {...args} /></div>,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(rowsOf(dayButtons(canvasElement)).map((r) => r.length)).toEqual([3, 7, 7, 7, 7]));
    const card = (canvasElement.querySelector('[aria-label="Choose a date"]') as HTMLElement).getBoundingClientRect();
    await expect(Math.round(card.width)).toBe(320);
  },
};
export const Interactive: Story = {
  render: (args) => {
    const [sel, setSel] = React.useState<{start: string | null; end: string | null}>({start: '2026-06-15', end: null});
    return <DatePicker {...args} value={sel.start ?? undefined} onChange={setSel} />;
  },
};

const dayNamed = (root: HTMLElement, prefix: string): HTMLElement => {
  const found = dayButtons(root).find((b) => (b.getAttribute('aria-label') ?? '').startsWith(prefix));
  if (!found) throw new Error('No day button whose label starts with "' + prefix + '"');
  return found;
};
/* In a right-to-left grid the earlier day sits to the RIGHT, so ArrowRight steps back one day and ArrowLeft forward. */
const rtlGridPlay: Story['play'] = async ({canvasElement}) => {
  await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
  dayNamed(canvasElement, 'Monday, June 15').focus();
  await userEvent.keyboard('{ArrowRight}');
  await waitFor(() => expect(dayNamed(canvasElement, 'Sunday, June 14')).toHaveFocus());
  await expect(dayNamed(canvasElement, 'Sunday, June 14').getBoundingClientRect().left).toBeGreaterThan(dayNamed(canvasElement, 'Monday, June 15').getBoundingClientRect().left);
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
  await waitFor(() => expect(dayNamed(canvasElement, 'Tuesday, June 16')).toHaveFocus());
};
/** `dir="rtl"` without the React Native flag: the grid arrows follow the mirrored grid. */
export const KeyboardRtlDirOnly: Story = {decorators: [rtlDirOnly], play: rtlGridPlay};
/** `dir="rtl"` with the flag on: same behaviour. */
export const KeyboardRtlDirAndFlag: Story = {decorators: [rtlDirAndFlag], play: rtlGridPlay};
/** LTR: ArrowRight is the next day, to the right. */
export const KeyboardLtr: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    dayNamed(canvasElement, 'Monday, June 15').focus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(dayNamed(canvasElement, 'Tuesday, June 16')).toHaveFocus());
  },
};

/* The previous-month chevron points toward the start edge: left in LTR, right when the page reads right to left. */
const chevronGlyph = (root: HTMLElement, name: string) => within(root).getByRole('button', {name}).textContent;
const chevronsPlay = (rtl: boolean): Story['play'] => async ({canvasElement}) => {
  await waitFor(() => expect(chevronGlyph(canvasElement, 'Previous month')).toBe(rtl ? 'chevron_right' : 'chevron_left'));
  await expect(chevronGlyph(canvasElement, 'Next month')).toBe(rtl ? 'chevron_left' : 'chevron_right');
};
export const ChevronsLtr: Story = {play: chevronsPlay(false)};
/** `dir="rtl"` without the React Native flag mirrors the month chevrons. */
export const ChevronsRtlDirOnly: Story = {decorators: [rtlDirOnly], play: chevronsPlay(true)};
export const ChevronsRtlDirAndFlag: Story = {decorators: [rtlDirAndFlag], play: chevronsPlay(true)};

/* Each check clicks its control, and a click picks a day or changes the month, so the stories below split what one click would disturb. */
/** Web: a plain day, the month arrows, the text actions and the mode toggle show the shared layer. A plain day is checked where its neighbours are plain too: the 3dp ring reaches 1dp into a neighbouring row's fill, since rows are 4dp apart. */
export const StateLayers: Story = {
  args: {value: '2026-06-15', onCancel: () => {}, onConfirm: () => {}},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    await expectStateLayers(dayNamed(canvasElement, 'Tuesday, June 2'), {radius: 20, programmaticFocus: true});
    await expectStateLayers(canvas.getByRole('button', {name: 'Previous month'}), {radius: 20});
    await expectStateLayers(canvas.getByRole('button', {name: 'Next month'}), {radius: 20});
    await expectStateLayers(canvas.getByRole('button', {name: 'Cancel'}), {radius: 20});
    await expectStateLayers(canvas.getByRole('button', {name: 'OK'}), {radius: 20});
    await expectStateLayers(canvas.getByRole('button', {name: 'Switch to keyboard entry'}), {radius: 20});
  },
};

/** Web: the selected day keeps its medium radius under the layer, in the on-colour of its fill. */
export const StateLayersSelectedDay: Story = {
  args: {value: '2026-06-10'},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    await expectStateLayers(dayNamed(canvasElement, 'Wednesday, June 10'), {radius: 12, programmaticFocus: true});
  },
};

/** Web: a day inside the range band takes the on-colour of the secondary container. */
export const StateLayersRangeBand: Story = {
  args: {range: true, value: '2026-06-10', rangeEnd: '2026-06-18'},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    await expectStateLayers(dayNamed(canvasElement, 'Saturday, June 13'), {radius: 20, programmaticFocus: true});
  },
};

/* WCAG contrast of two opaque computed `rgb(...)` colours. */
const luminanceOf = (css: string) => {
  const [r = 0, g = 0, b = 0] = (css.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => {
    const x = Number(v) / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratioOf = (a: string, b: string) => {
  const [hi = 0, lo = 0] = [luminanceOf(a), luminanceOf(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/* The ring is read against what touches its outer edge: the surface gap when the ring draws one, else the neighbour's fill. */
const ringAgainstNeighbour = (canvasElement: HTMLElement, neighbour: HTMLElement) => {
  const ring = canvasElement.querySelector<HTMLElement>('[data-focus-ring]');
  const gap = canvasElement.querySelector<HTMLElement>('[data-focus-gap]');
  const fill = Array.from(neighbour.querySelectorAll<HTMLElement>('div')).find((d) => d.getBoundingClientRect().width === 40);
  if (!ring || !fill) throw new Error('No focus ring or neighbour fill to compare');
  const against = gap ? getComputedStyle(gap).borderTopColor : getComputedStyle(fill).backgroundColor;
  return ratioOf(getComputedStyle(ring).borderTopColor, against);
};

/** A keyboard-focused day directly above a selected day. The ring must reach 3:1 against what it touches: the focus ring draws
 * a 1dp surface gap between itself and the selected day's fill (see FocusRing). */
export const FocusedDayAboveSelectedNeighbour: Story = {
  args: {value: '2026-06-10'},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    const day = dayNamed(canvasElement, 'Wednesday, June 3');
    const below = dayNamed(canvasElement, 'Wednesday, June 10');
    below.focus();
    await userEvent.keyboard('{ArrowUp}');
    await waitFor(() => expect(day).toHaveFocus());
    await waitFor(() => expect(canvasElement.querySelector('[data-focus-ring]')).not.toBeNull());
    await expect(ringAgainstNeighbour(canvasElement, below)).toBeGreaterThanOrEqual(3);
  },
};
/** The mirror case: the keyboard-focused day sits directly below the selected day. Same 3:1 requirement. */
export const FocusedDayBelowSelectedNeighbour: Story = {
  args: {value: '2026-06-10'},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    const above = dayNamed(canvasElement, 'Wednesday, June 10');
    const day = dayNamed(canvasElement, 'Wednesday, June 17');
    above.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(day).toHaveFocus());
    await waitFor(() => expect(canvasElement.querySelector('[data-focus-ring]')).not.toBeNull());
    await expect(ringAgainstNeighbour(canvasElement, above)).toBeGreaterThanOrEqual(3);
  },
};
/** The above-neighbour case in dark mode: the surface gap is read against the dark card. */
export const FocusedDayAboveSelectedNeighbourDark: Story = {...FocusedDayAboveSelectedNeighbour, globals: {mode: 'dark'}};

/** The day cell answers presses over its full row height, 44dp: rows are 44dp apart, so a cell cannot reach the 48dp minimum
 * without its extended target landing on the row above and below. The documented cap is 44dp high. */
export const HitTarget: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    expectHitTarget(dayNamed(canvasElement, 'Wednesday, June 10'), {height: 44});
    expectNoStolenPresses(canvasElement);
  },
};

/** The same checks in dark mode: the ring is read against the dark surface and must still reach 3:1. */
export const StateLayersDark: Story = {...StateLayers, globals: {mode: 'dark'}};

/**
 * A parent that changes `value`, `month`, `year` or `mode` after mount is followed: the heading, the visible month and the
 * selected day move to the new value, and the entry mode switches. They were seeded once and then ignored (#233).
 */
export const ResyncsFromProps: Story = {
  render: (args) => {
    const [value, setValue] = React.useState('2026-06-15');
    const [mode, setMode] = React.useState<'calendar' | 'input'>('calendar');
    const [ym, setYm] = React.useState({month: 5, year: 2026});
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          <Button variant="outlined" onPress={() => { setValue('2026-07-04'); setYm({month: 6, year: 2026}); }}>Pick July 4</Button>
          <Button variant="outlined" onPress={() => setYm({month: 8, year: 2026})}>Show September</Button>
          <Button variant="outlined" onPress={() => setMode((m) => (m === 'calendar' ? 'input' : 'calendar'))}>Toggle mode</Button>
        </View>
        <DatePicker {...args} value={value} month={ym.month} year={ym.year} mode={mode} />
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await waitFor(() => expect(c.getByText('Mon, Jun 15')).toBeInTheDocument());
    await userEvent.click(c.getByRole('button', {name: 'Pick July 4'}));
    await waitFor(() => expect(c.getByText('Sat, Jul 4')).toBeInTheDocument());
    await expect(c.getByText('July 2026')).toBeInTheDocument();
    await expect(dayNamed(canvasElement, 'Saturday, July 4')).toHaveAttribute('aria-pressed', 'true');
    await expect(dayNamed(canvasElement, 'Saturday, July 4')).toHaveAttribute('tabindex', '0');
    await userEvent.click(c.getByRole('button', {name: 'Show September'}));
    await waitFor(() => expect(c.getByText('September 2026')).toBeInTheDocument());
    await userEvent.click(c.getByRole('button', {name: 'Toggle mode'}));
    await waitFor(() => expect(c.getByRole('textbox')).toHaveValue('2026-07-04'));
  },
};

/** The mode toggle, the month chevrons and the Cancel and OK actions are drawn at 40dp but answer presses over 48dp, without reaching into each other. */
export const IconAndActionHitTargets: Story = {
  args: {onCancel: fn(), onConfirm: fn()},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    for (const name of ['Switch to keyboard entry', 'Previous month', 'Next month', 'Cancel', 'OK']) expectHitTarget(c.getByRole('button', {name}), {height: 48, width: 48});
    expectNoStolenPresses(canvasElement);
  },
};

/**
 * Web: the selected day says so. The cell comment promised `aria-pressed`, but react-native-web drops `accessibilityState`,
 * so a selected day was announced like any other. In a range, the ends and the days between are pressed; the rest are not.
 */
export const SelectedDayAnnounced: Story = {
  args: {range: true, value: '2026-06-10', rangeEnd: '2026-06-12'},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    for (const d of ['Wednesday, June 10', 'Thursday, June 11', 'Friday, June 12']) await expect(dayNamed(canvasElement, d)).toHaveAttribute('aria-pressed', 'true');
    await expect(dayNamed(canvasElement, 'Saturday, June 13')).toHaveAttribute('aria-pressed', 'false');
  },
};

/**
 * A parent that re-renders with an inline `Date` (a new object each render, the same day) does not wipe what the user picked:
 * the resync compares the civil day, not the object.
 */
export const InlineDateParentRerender: Story = {
  render: (args) => {
    const [n, setN] = React.useState(0);
    return (
      <>
        <Button variant="text" onPress={() => setN(n + 1)}>{`Re-render ${n}`}</Button>
        <DatePicker {...args} value={new Date(2026, 5, 15)} />
      </>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    await userEvent.click(dayNamed(canvasElement, 'Saturday, June 20'));
    await waitFor(() => expect(c.getByText('Sat, Jun 20')).toBeInTheDocument());
    await userEvent.click(c.getByRole('button', {name: 'Re-render 0'}));
    await waitFor(() => expect(c.getByRole('button', {name: 'Re-render 1'})).toBeInTheDocument());
    await expect(c.getByText('Sat, Jun 20')).toBeInTheDocument();
    await expect(dayNamed(canvasElement, 'Saturday, June 20')).toHaveAttribute('aria-pressed', 'true');
  },
};

/**
 * A controlled range whose end lands in the next month: the parent echoes the selection back, and the picker stays on the month
 * the user is in, with focus on the day just picked, instead of jumping back to the start's month and dropping focus.
 */
export const ControlledRangeAcrossMonths: Story = {
  args: {range: true},
  render: (args) => {
    const [sel, setSel] = React.useState<{start: string | null; end: string | null}>({start: null, end: null});
    return <DatePicker {...args} value={sel.start ?? undefined} rangeEnd={sel.end ?? undefined} onChange={setSel} />;
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    await userEvent.click(dayNamed(canvasElement, 'Sunday, June 28'));
    await userEvent.click(c.getByRole('button', {name: 'Next month'}));
    await waitFor(() => expect(c.getByText('July 2026')).toBeInTheDocument());
    const end = dayNamed(canvasElement, 'Friday, July 3');
    end.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(dayNamed(canvasElement, 'Friday, July 3')).toHaveAttribute('aria-pressed', 'true'));
    await expect(c.getByText('July 2026')).toBeInTheDocument();
    await expect(dayNamed(canvasElement, 'Friday, July 3')).toHaveFocus();
  },
};

/* A theme whose corners differ from the defaults, so a component that reads the static tokens shows up. */
function OddShapes({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  return <ThemeContext.Provider value={{...theme, shape: {...theme.shape, small: 5, largeIncreased: 11, extraLarge: 7}}}>{children}</ThemeContext.Provider>;
}
const cornerOf = (n: Element) => getComputedStyle(n).borderTopLeftRadius;
/** The card and the day shapes take their corners from the theme. */
export const ThemeShapes: Story = {
  decorators: [(Story) => <OddShapes><Story /></OddShapes>],
  play: async ({canvas, canvasElement}) => {
    await expect(cornerOf(canvas.getByRole('group', {name: 'Choose a date'}))).toBe('7px');
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(30));
    await expect(cornerOf(dayNamed(canvasElement, 'Tuesday, June 2').firstElementChild!)).toBe('11px');
  },
};

/** Web: the month arrows and the entry toggle draw their glyphs with `Icon` (hidden from assistive tech, and the right font name on device), not a raw text node. */
export const Icons: Story = {
  play: async ({canvas}) => {
    for (const [name, glyph] of [['Previous month', 'chevron_left'], ['Next month', 'chevron_right'], ['Switch to keyboard entry', 'keyboard']] as const) {
      /* Icon's own hidden glyph in the icon font, or its dashed box where that font did not load (as in TimePicker's EntryToggleIcon). */
      const icons = [...canvas.getByRole('button', {name}).querySelectorAll<HTMLElement>('[aria-hidden="true"]')].filter((n) => {
        const cs = getComputedStyle(n);
        return (cs.fontFamily.includes('Material Symbols') && n.textContent === glyph) || (cs.borderStyle === 'dashed' && n.textContent === '');
      });
      await expect(icons).toHaveLength(1);
    }
  },
};

/**
 * Typed entry obeys `isDayDisabled`, like the grid: a blocked date shows the reason and `onChange` is not called. Picking
 * another day in the calendar drops the rejected text.
 */
export const InputUnavailable: Story = {
  args: {mode: 'input', onChange: fn(), onInvalid: fn(), isDayDisabled: (d: string) => (d === '2026-06-20' ? 'Fully booked' : d === '2026-06-21')},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    const type = async (text: string) => {
      const field = c.getByRole('textbox');
      await userEvent.clear(field);
      (args.onChange as ReturnType<typeof fn>).mockClear();
      await userEvent.type(field, text);
    };
    await type('2026-06-20');
    await expect(c.getByText('Fully booked')).toBeInTheDocument();
    await expect(args.onChange).not.toHaveBeenCalled();
    await type('2026-06-21');
    await expect(c.getByText('That date is not available')).toBeInTheDocument();
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(args.onInvalid).not.toHaveBeenCalled();
    await type('2026-06-22');
    await expect(c.queryByText('That date is not available')).not.toBeInTheDocument();
    await expect(args.onChange).toHaveBeenCalledWith({start: '2026-06-22', end: null});
    await type('2026-06-20');
    await userEvent.click(c.getByRole('button', {name: 'Switch to calendar'}));
    await userEvent.click(dayNamed(canvasElement, 'Tuesday, June 23'));
    await userEvent.click(c.getByRole('button', {name: 'Switch to keyboard entry'}));
    await expect(c.getByRole('textbox')).toHaveValue('2026-06-23');
    await expect(c.queryByText('Fully booked')).not.toBeInTheDocument();
  },
};
/** In a range, typing edits the start: a blocked start is refused and the end is kept. */
export const InputUnavailableRange: Story = {
  args: {mode: 'input', range: true, value: '2026-06-10', rangeEnd: '2026-06-18', onChange: fn(), isDayDisabled: (d: string) => d === '2026-06-12' && 'Closed for a holiday'},
  play: async ({canvas, args}) => {
    const field = canvas.getByRole('textbox');
    await userEvent.clear(field);
    (args.onChange as ReturnType<typeof fn>).mockClear();
    await userEvent.type(field, '2026-06-12');
    await expect(canvas.getByText('Closed for a holiday')).toBeInTheDocument();
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.clear(field);
    await userEvent.type(field, '2026-06-11');
    await expect(args.onChange).toHaveBeenLastCalledWith({start: '2026-06-11', end: '2026-06-18'});
  },
};
/**
 * `onMonthChange(year, month)` reports the month the user moves to (`month` is 0 to 11, as the prop), from the chevrons and
 * the keyboard. It is silent on mount and when the parent changes the props.
 */
export const MonthChange: Story = {
  args: {value: '2026-12-15', month: 11, onMonthChange: fn()},
  /* The story holds `month` and `year` as state, so their controls would change nothing. */
  parameters: {controls: {exclude: ['month', 'year']}},
  render: (args) => {
    const [ym, setYm] = React.useState({year: 2026, month: 11});
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <Button variant="outlined" onPress={() => setYm({year: 2027, month: 4})}>Show May</Button>
        <DatePicker {...args} year={ym.year} month={ym.month} onMonthChange={(year, month) => { setYm({year, month}); args.onMonthChange?.(year, month); }} />
      </View>
    );
  },
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    const last = async (year: number, month: number, title: string) => {
      await waitFor(() => expect(c.getByText(title)).toBeInTheDocument());
      await expect(args.onMonthChange).toHaveBeenLastCalledWith(year, month);
    };
    await waitFor(() => expect(dayButtons(canvasElement).length).toBe(31));
    await expect(args.onMonthChange).not.toHaveBeenCalled();
    await userEvent.click(c.getByRole('button', {name: 'Next month'}));
    await last(2027, 0, 'January 2027');
    await userEvent.click(c.getByRole('button', {name: 'Previous month'}));
    await last(2026, 11, 'December 2026');
    dayNamed(canvasElement, 'Thursday, December 31').focus();
    await userEvent.keyboard('{ArrowRight}');
    await last(2027, 0, 'January 2027');
    await waitFor(() => expect(dayNamed(canvasElement, 'Friday, January 1')).toHaveFocus());
    await userEvent.keyboard('{PageDown}');
    await last(2027, 1, 'February 2027');
    await waitFor(() => expect(dayNamed(canvasElement, 'Monday, February 1')).toHaveFocus());
    await userEvent.keyboard('{ArrowRight}');
    await expect(args.onMonthChange).toHaveBeenCalledTimes(4);
    await userEvent.click(c.getByRole('button', {name: 'Show May'}));
    await waitFor(() => expect(c.getByText('May 2027')).toBeInTheDocument());
    await expect(args.onMonthChange).toHaveBeenCalledTimes(4);
  },
};
/**
 * Availability that changes after typing. A refused date stays refused, with its reason, until the person edits the text,
 * so `onChange` only follows a user action. Typing never calls `onMonthChange`.
 */
export const InputAvailabilityLoads: Story = {
  args: {mode: 'input', onChange: fn(), onConfirm: fn(), onMonthChange: fn()},
  render: (args) => {
    const [full, setFull] = React.useState(true);
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <Button variant="outlined" onPress={() => setFull(!full)}>Toggle availability</Button>
        <DatePicker {...args} isDayDisabled={(d) => full && d === '2026-08-20' && 'Fully booked'} />
      </View>
    );
  },
  play: async ({canvas, args}) => {
    const toggle = canvas.getByRole('button', {name: 'Toggle availability'});
    await userEvent.clear(canvas.getByRole('textbox'));
    await userEvent.type(canvas.getByRole('textbox'), '2026-08-20');
    await expect(canvas.getByText('Fully booked')).toBeInTheDocument();
    (args.onChange as ReturnType<typeof fn>).mockClear();
    await userEvent.click(canvas.getByRole('button', {name: 'Switch to calendar'}));
    await userEvent.click(toggle);
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('button', {name: 'Switch to keyboard entry'}));
    await expect(canvas.getByRole('textbox')).toHaveValue('2026-08-20');
    await expect(canvas.getByText('Fully booked')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenLastCalledWith({start: null, end: null});
    await expect(args.onChange).not.toHaveBeenCalled();
    await userEvent.type(canvas.getByRole('textbox'), '{Backspace}0');
    await expect(args.onChange).toHaveBeenLastCalledWith({start: '2026-08-20', end: null});
    await expect(canvas.queryByText('Fully booked')).not.toBeInTheDocument();
    await expect(args.onMonthChange).not.toHaveBeenCalled();
  },
};
/** A `value` set by the parent replaces a refused entry, also when it is the day already selected. */
export const InputValueClearsRefusal: Story = {
  args: {onChange: fn(), isDayDisabled: (d: string) => d === '2026-06-20' && 'Fully booked'},
  render: (args) => {
    const [value, setValue] = React.useState('2026-06-15');
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <Button variant="outlined" onPress={() => setValue('2026-06-23')}>Set June 23</Button>
        <DatePicker {...args} value={value} />
      </View>
    );
  },
  play: async ({canvasElement, canvas}) => {
    await userEvent.click(dayNamed(canvasElement, 'Tuesday, June 23'));
    await userEvent.click(canvas.getByRole('button', {name: 'Switch to keyboard entry'}));
    /* The last digit is overtyped, so the text goes straight to June 20 and June 23 stays selected. Deleting first would
       pass through partial text, which clears the selection. */
    await userEvent.type(canvas.getByRole('textbox'), '0', {initialSelectionStart: 9, initialSelectionEnd: 10});
    await expect(canvas.getByText('Fully booked')).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', {name: 'Set June 23'}));
    await waitFor(() => expect(canvas.getByRole('textbox')).toHaveValue('2026-06-23'));
    await expect(canvas.queryByText('Fully booked')).not.toBeInTheDocument();
  },
};
/** `error` without `errorText` keeps the reason for a blocked date: a real date is never called invalid. */
export const InputUnavailableForcedError: Story = {
  args: {mode: 'input', error: true, isDayDisabled: (d: string) => d === '2026-06-20' && 'Fully booked'},
  play: async ({canvas}) => {
    const field = canvas.getByRole('textbox');
    await userEvent.clear(field);
    await userEvent.type(field, '2026-06-20');
    await expect(canvas.getByText('Fully booked')).toBeInTheDocument();
  },
};
/** Two activations before a render move two months and report each one. */
export const MonthChangeBatched: Story = {
  args: {onMonthChange: fn()},
  play: async ({canvas, args}) => {
    const next = canvas.getByRole('button', {name: 'Next month'});
    next.click();
    next.click();
    await waitFor(() => expect(canvas.getByText('August 2026')).toBeInTheDocument());
    await expect(args.onMonthChange).toHaveBeenCalledTimes(2);
    await expect(args.onMonthChange).toHaveBeenLastCalledWith(2026, 7);
  },
};

/**
 * Text that stops being a date reaches the parent as `start: null`, so Save disables instead of storing a day the field
 * no longer shows. The parent's `null` coming back through `value` leaves the typed text alone.
 */
export const InputPartialClearsSelection: Story = {
  args: {mode: 'input', onChange: fn(), onConfirm: fn(), onInvalid: fn()},
  /* The story holds `value` as state, so its control would change nothing. */
  parameters: {controls: {exclude: ['value']}},
  render: (args) => {
    const [date, setDate] = React.useState<string | undefined>('2026-03-10');
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <DatePicker {...args} value={date} month={2} onChange={(s) => { setDate(s.start ?? undefined); args.onChange?.(s); }} />
        <Button variant="filled" disabled={!date} onPress={() => {}}>Save</Button>
      </View>
    );
  },
  play: async ({canvas, args}) => {
    const field = canvas.getByRole('textbox');
    const save = canvas.getByRole('button', {name: 'Save'});
    await expect(save).toBeEnabled();
    await userEvent.type(field, '{Backspace}{Backspace}{Backspace}');
    await expect(field).toHaveValue('2026-03');
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await expect(args.onChange).toHaveBeenLastCalledWith({start: null, end: null});
    await expect(save).toBeDisabled();
    await expect(canvas.getByText('Select date')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenLastCalledWith({start: null, end: null});
    await userEvent.type(field, '-10');
    await expect(args.onChange).toHaveBeenLastCalledWith({start: '2026-03-10', end: null});
    await expect(save).toBeEnabled();
    /* A full-length date that does not exist clears it too. */
    await userEvent.type(field, '{Backspace}{Backspace}99');
    await expect(args.onInvalid).toHaveBeenCalledWith('2026-03-99');
    await expect(save).toBeDisabled();
  },
};
/** In a range, partial text clears the start only: the end is kept and the heading still shows it. */
export const InputPartialKeepsRangeEnd: Story = {
  tags: ['!autodocs'],
  args: {mode: 'input', range: true, value: '2026-06-10', rangeEnd: '2026-06-15', onChange: fn()},
  play: async ({canvas, args}) => {
    await userEvent.type(canvas.getByRole('textbox'), '{Backspace}');
    await expect(args.onChange).toHaveBeenLastCalledWith({start: null, end: '2026-06-15'});
    await expect(canvas.getByText('Select date – Mon, Jun 15')).toBeVisible();
    await userEvent.type(canvas.getByRole('textbox'), '2');
    await expect(args.onChange).toHaveBeenLastCalledWith({start: '2026-06-12', end: '2026-06-15'});
  },
};
/**
 * `today` sets the day marked as today, for an app in another time zone or a fixed clock. With no `value`, `month` or
 * `year` it also picks the first month and the focused day. Changing it later moves the mark, not the month.
 */
export const TodayOverride: Story = {
  args: {value: undefined, month: undefined, year: undefined, today: '2026-03-12'},
  /* The story moves `today` itself, so its control would change nothing. */
  parameters: {controls: {exclude: ['today']}},
  render: (args) => {
    const [today, setToday] = React.useState('2026-03-12');
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <Button variant="outlined" onPress={() => setToday('2026-03-20')}>Move today to March 20</Button>
        <DatePicker {...args} today={today} />
      </View>
    );
  },
  play: async ({canvasElement, canvas}) => {
    const current = () => canvasElement.querySelectorAll('[aria-current="date"]');
    const march12 = dayNamed(canvasElement, 'Thursday, March 12');
    await expect(canvas.getByText('March 2026')).toBeInTheDocument();
    await expect(current()).toHaveLength(1);
    await expect(march12).toHaveAttribute('aria-current', 'date');
    await expect(march12).toHaveAttribute('tabindex', '0');
    await userEvent.click(canvas.getByRole('button', {name: 'Move today to March 20'}));
    await waitFor(() => expect(dayNamed(canvasElement, 'Friday, March 20')).toHaveAttribute('aria-current', 'date'));
    await expect(current()).toHaveLength(1);
    await expect(march12).toHaveAttribute('tabindex', '0');
  },
};

/** A `today` that is not a real date, such as month 13, is ignored: the device's date is marked and its month shown. */
export const TodayNotADate: Story = {
  tags: ['!autodocs'],
  args: {value: undefined, month: undefined, year: undefined, today: '2020-13-05'},
  play: async ({canvasElement, canvas}) => {
    const now = new Date();
    await expect(canvas.getByText(new Intl.DateTimeFormat('en-US', {month: 'long', year: 'numeric'}).format(now))).toBeInTheDocument();
    const marked = canvasElement.querySelectorAll('[aria-current="date"]');
    await expect(marked).toHaveLength(1);
    await expect(marked[0]).toHaveAccessibleName(new Intl.DateTimeFormat('en-US', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(now));
  },
};
