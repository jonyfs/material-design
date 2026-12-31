import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expectHitTarget, expectNoStolenPresses} from '../../testing/expectHitTarget';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {TimePicker} from './TimePicker';
import {OUTER_12, OUTER_24, INNER_24} from './dialHit.js';

const meta = {
  title: 'Expressive/TimePicker',
  component: TimePicker,
  tags: ['autodocs'],
  args: {hour: 9, minute: 30, period: 'AM', mode: 'dial', hourCycle: 'h12'},
  argTypes: {
    mode: {control: 'select', options: ['dial', 'input']},
    hourCycle: {control: 'select', options: ['h12', 'h23']},
    /* Not read on the 24-hour clock, so the control is not offered there. */
    period: {control: 'select', options: ['AM', 'PM'], if: {arg: 'hourCycle', neq: 'h23'}},
    /* The range depends on the clock, which a control cannot follow. */
    hour: {control: {type: 'number', min: 0, max: 23}, description: '1-12 on `h12`, 0-23 on `h23`.'},
    minute: {control: {type: 'number', min: 0, max: 59}},
    onChange: {action: 'change'},
    onCancel: {action: 'cancel'},
    onConfirm: {action: 'confirm'},
  },
} satisfies Meta<typeof TimePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Dial: Story = {args: {mode: 'dial'}};
export const Input: Story = {args: {mode: 'input'}};
export const Afternoon: Story = {args: {hour: 3, minute: 45, period: 'PM'}};
export const Interactive: Story = {
  render: (args) => {
    const [v, setV] = React.useState({hour: 9, minute: 30, period: 'AM'});
    React.useEffect(() => { setV({hour: args.hour ?? 9, minute: args.minute ?? 30, period: args.period ?? 'AM'}); }, [args.hour, args.minute, args.period]);
    return <TimePicker {...args} hour={v.hour} minute={v.minute} period={v.period as 'AM' | 'PM'} onChange={setV} />;
  },
};

/** Web: every dial number and both AM/PM buttons reach 48dp (measured with hit tests), and no dial number steals a neighbour's presses. Fails on main (issue #160). */
export const HitTarget: Story = {
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    for (let h = 1; h <= 12; h++) expectHitTarget(canvas.getByRole('button', {name: 'Hour ' + String(h).padStart(2, '0')}), {height: 48, width: 48});
    await userEvent.click(canvas.getByRole('button', {name: /Select minute/}));
    for (let m = 0; m < 60; m += 5) expectHitTarget(canvas.getByRole('button', {name: 'Minute ' + String(m).padStart(2, '0')}), {height: 48, width: 48});
    expectHitTarget(canvas.getByRole('button', {name: 'AM'}), {height: 48, width: 48});
    expectHitTarget(canvas.getByRole('button', {name: 'PM'}), {height: 48, width: 48});
    /* The unit chips show their number and are named with it (#248). */
    for (const name of [/Select hour/, /Select minute/]) {
      const chip = canvas.getByRole('button', {name});
      await expect(chip.getAttribute('aria-label')).toContain(chip.textContent ?? '?');
    }
    expectNoStolenPresses(canvasElement);
  },
};

/** Web: Cancel and OK are 40dp text buttons whose press target reaches 48dp tall (hitSlop alone is ignored on the web),
 *  the entry-mode toggle is 48dp, and none of the three steals a neighbour's presses (#220). */
export const ActionsHitTarget: Story = {
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    expectHitTarget(canvas.getByRole('button', {name: 'Cancel'}), {height: 48, width: 48});
    expectHitTarget(canvas.getByRole('button', {name: 'OK'}), {height: 48, width: 48});
    expectHitTarget(canvas.getByRole('button', {name: 'Switch to keyboard entry'}), {height: 48, width: 48});
    expectNoStolenPresses(canvasElement);
  },
};

/** Web: the entry-mode toggle draws its glyph with `Icon` (the icon font, hidden from assistive tech), not a raw text node (#220). */
export const EntryToggleIcon: Story = {
  play: async ({canvasElement}) => {
    const toggle = within(canvasElement).getByRole('button', {name: 'Switch to keyboard entry'});
    await expect(toggle).toHaveAccessibleName('Switch to keyboard entry');
    /* Icon renders its glyph hidden from assistive tech (or a dashed box when the font is missing); a raw Text glyph is exposed.
       Any aria-hidden descendant would pass a bare check, so the node must be the Icon itself: the icon-font glyph
       (the "keyboard" ligature in the Material Symbols font) or Icon's dashed missing-font box. */
    const hidden = [...toggle.querySelectorAll<HTMLElement>('[aria-hidden="true"]')];
    const isIcon = (n: HTMLElement) => {
      const cs = getComputedStyle(n);
      const glyph = cs.fontFamily.includes('Material Symbols') && n.textContent === 'keyboard';
      const missingFontBox = cs.borderStyle === 'dashed' && n.textContent === '';
      return glyph || missingFontBox;
    };
    await expect(hidden.filter(isIcon)).toHaveLength(1);
  },
};

/** onChange reports only the user's changes: normalizing a prop (hour 13 shows as 12) does not call it. onConfirm gets the normalized time. */
export const ConfirmIsTheSourceOfTruth: Story = {
  args: {hour: 13, minute: 75, period: 'PM', onChange: fn(), onConfirm: fn()},
  play: async ({args, canvasElement}) => {
    await userEvent.click(within(canvasElement).getByRole('button', {name: 'OK'}));
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(args.onConfirm).toHaveBeenCalledWith({hour: 12, minute: 59, period: 'PM'});
  },
};

/** Web: the active unit and period publish aria-pressed. Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaPressed: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-pressed="true"]')).not.toBeNull());
    await expect(canvasElement.querySelector('[aria-pressed="false"]')).not.toBeNull();
  },
};

/** Web: the unit chips, the AM/PM toggle, the dial numbers, the mode toggle and the text actions all show the shared layer. */
export const StateLayers: Story = {
  args: {onCancel: () => {}, onConfirm: () => {}},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await expectStateLayers(canvas.getByRole('button', {name: /Select hour/}), {radius: 8});
    await expectStateLayers(canvas.getByRole('button', {name: 'PM'}), {radius: 0});
    await expectStateLayers(canvas.getByRole('button', {name: 'Hour 03'}), {radius: 20});
    await expectStateLayers(canvas.getByRole('button', {name: 'Hour 09'}), {radius: 20});
    await expectStateLayers(canvas.getByRole('button', {name: 'Switch to keyboard entry'}), {radius: 24});
    await expectStateLayers(canvas.getByRole('button', {name: 'Cancel'}), {radius: 20});
    await expectStateLayers(canvas.getByRole('button', {name: 'OK'}), {radius: 20});
  },
};

/** The same checks in dark mode: the ring is read against the dark surface and must still reach 3:1. */
export const StateLayersDark: Story = {...StateLayers, globals: {mode: 'dark'}};

/**
 * Out-of-range props are normalized, not shown as given: hour 13 becomes 12, minute 75 becomes 59 (the same
 * clamp the keyboard fields apply), and period "am" becomes AM. OK reports the normalized time.
 */
export const OutOfRangeProps: Story = {
  args: {hour: 13, minute: 75, period: 'am' as 'AM', onConfirm: fn()},
  play: async ({args, canvasElement}) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', {name: 'Select hour, currently 12'})).toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: 'Select minute, currently 59'})).toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: 'AM'})).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas.getByRole('button', {name: 'Hour 12'})).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenCalledWith({hour: 12, minute: 59, period: 'AM'});
  },
};

/**
 * A minute between two ticks (32) is kept as given. The dial still shows the nearest tick (30) highlighted, but no
 * tick reports pressed: "Minute 30, pressed" would tell a screen reader the wrong value. The minute chip names it.
 */
export const MinuteBetweenTicks: Story = {
  args: {hour: 9, minute: 32, period: 'AM', onConfirm: fn()},
  play: async ({args, canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {name: 'Select minute, currently 32'}));
    await expect(canvas.getByRole('button', {name: 'Minute 30'})).toHaveAttribute('aria-pressed', 'false');
    await expect(canvasElement.querySelectorAll('[data-md-dial-tick][aria-pressed="true"]').length).toBe(0);
    const marked = [...canvasElement.querySelectorAll('[data-md-dial-mark]')];
    await expect(marked.map((t) => t.getAttribute('aria-label'))).toEqual(['Minute 30']);
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenCalledWith({hour: 9, minute: 32, period: 'AM'});
  },
};

/** Typing 00 in the keyboard hour field reads 12, the same rule the `hour` prop follows (12 AM, not 01 AM). */
export const KeyboardHourZero: Story = {
  args: {mode: 'input', hour: 9, minute: 15, period: 'AM', onConfirm: fn()},
  play: async ({args, canvasElement}) => {
    const canvas = within(canvasElement);
    const hourField = canvas.getByLabelText('Hour');
    await userEvent.click(hourField);
    await userEvent.keyboard('00');
    await userEvent.tab();
    await waitFor(() => expect(hourField).toHaveValue('12'));
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenCalledWith({hour: 12, minute: 15, period: 'AM'});
  },
};

/** The 24-hour clock: no AM/PM, 00-11 on the outer ring, 12-23 on the inner one, and the hour reported as 0-23. */
export const TwentyFourHour: Story = {
  args: {hourCycle: 'h23', hour: 15, minute: 45, onChange: fn(), onConfirm: fn()},
  play: async ({args, canvas, userEvent}) => {
    await expect(canvas.queryByRole('button', {name: 'AM'})).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', {name: 'PM'})).not.toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: 'Select hour, currently 15'})).toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: 'Hour 15'})).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', {name: 'Hour 00'}));
    await expect(args.onChange).toHaveBeenLastCalledWith({hour: 0, minute: 45, period: 'AM'});
    await userEvent.click(canvas.getByRole('button', {name: 'Hour 23'}));
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenCalledWith({hour: 23, minute: 45, period: 'PM'});
  },
};

export const TwentyFourHourDark: Story = {...TwentyFourHour, globals: {mode: 'dark'}};

/**
 * Web, at the full 256dp dial: the outer numbers answer over 48dp. The inner ring is a declared gap: twelve numbers
 * on its short circle are 29dp apart, so each answers over at least its 26dp circle, above the 24dp minimum of
 * WCAG 2.5.8. No number takes a neighbour's presses. A narrower dial (a 320dp screen) scales the rings down, so
 * both figures shrink with it; that case is a declared gap too.
 */
export const TwentyFourHourHitTarget: Story = {
  args: {hourCycle: 'h23'},
  play: async ({canvas, canvasElement}) => {
    for (let h = 0; h < 24; h++) {
      const size = h < 12 ? 48 : 26;
      expectHitTarget(canvas.getByRole('button', {name: 'Hour ' + String(h).padStart(2, '0')}), {height: size, width: size});
    }
    expectNoStolenPresses(canvasElement);
  },
};

/** Typed entry on the 24-hour clock: 00 stays midnight, and an hour above 23 is clamped to 23. */
export const TwentyFourHourInput: Story = {
  args: {hourCycle: 'h23', mode: 'input', hour: 9, minute: 15, onConfirm: fn()},
  play: async ({args, canvas, userEvent}) => {
    const hourField = canvas.getByLabelText('Hour');
    await userEvent.click(hourField);
    await userEvent.keyboard('00');
    await userEvent.tab();
    await waitFor(() => expect(hourField).toHaveValue('00'));
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenLastCalledWith({hour: 0, minute: 15, period: 'AM'});
    await userEvent.click(hourField);
    await userEvent.keyboard('47');
    await userEvent.tab();
    await waitFor(() => expect(hourField).toHaveValue('23'));
    await userEvent.click(canvas.getByRole('button', {name: 'OK'}));
    await expect(args.onConfirm).toHaveBeenLastCalledWith({hour: 23, minute: 15, period: 'PM'});
  },
};

/* A real press at a point of the dial, given as an angle from 12 o'clock and a radius in shares of the dial width. */
async function pressDial(canvasElement: HTMLElement, userEvent: {pointer: (input: never) => Promise<void>}, degrees: number, radius: number) {
  const surface = canvasElement.querySelector<HTMLElement>('[data-md-dial-surface]')!;
  surface.scrollIntoView({block: 'center'});
  const box = surface.getBoundingClientRect();
  const a = (degrees - 90) * Math.PI / 180;
  const clientX = box.left + box.width / 2 + Math.cos(a) * box.width * radius;
  const clientY = box.top + box.height / 2 + Math.sin(a) * box.width * radius;
  const target = document.elementFromPoint(clientX, clientY)!;
  await expect(surface.contains(target)).toBe(true);
  await userEvent.pointer({keys: '[MouseLeft]', target, coords: {clientX, clientY}} as never);
}

/** Web: a press between the numbers picks the nearest one on its ring, and the centre picks none (24-hour face). */
export const SurfacePress24: Story = {
  args: {hourCycle: 'h23', hour: 9, minute: 15, onChange: fn()},
  play: async ({args, canvasElement, userEvent}) => {
    await pressDial(canvasElement, userEvent, 0, 0);
    await expect(args.onChange).not.toHaveBeenCalled();
    /* 14 degrees past a number is outside its own box and still nearest to it. */
    await pressDial(canvasElement, userEvent, 3 * 30 + 14, OUTER_24);
    await expect(args.onChange).toHaveBeenLastCalledWith({hour: 3, minute: 15, period: 'AM'});
    /* Inner circles leave almost no gap between neighbours, so this press is just inside one, towards the centre. */
    await pressDial(canvasElement, userEvent, 8 * 30, INNER_24 - 0.065);
    await expect(args.onChange).toHaveBeenLastCalledWith({hour: 20, minute: 15, period: 'PM'});
  },
};

/** The same on the 12-hour face and on the minute face. */
export const SurfacePress12: Story = {
  args: {hour: 9, minute: 15, onChange: fn()},
  play: async ({args, canvas, canvasElement, userEvent}) => {
    await pressDial(canvasElement, userEvent, 0, 0);
    await expect(args.onChange).not.toHaveBeenCalled();
    await pressDial(canvasElement, userEvent, 3 * 30 + 14, OUTER_12);
    await expect(args.onChange).toHaveBeenLastCalledWith({hour: 3, minute: 15, period: 'AM'});
    await pressDial(canvasElement, userEvent, 14, OUTER_12);
    await expect(args.onChange).toHaveBeenLastCalledWith({hour: 12, minute: 15, period: 'AM'});
    await userEvent.click(canvas.getByRole('button', {name: /Select minute/}));
    await pressDial(canvasElement, userEvent, 8 * 30 + 14, OUTER_12);
    await expect(args.onChange).toHaveBeenLastCalledWith({hour: 12, minute: 40, period: 'AM'});
  },
};

/* Presses where a number is drawn, moved towards the centre until it is off the number's own box, so the surface takes it.
   The point comes from the drawn centres, so it is right under any transform of the dial. */
const transformedPlay: Story['play'] = async ({args, canvas, canvasElement, userEvent}) => {
  const surface = canvasElement.querySelector<HTMLElement>('[data-md-dial-surface]')!;
  surface.scrollIntoView({block: 'center'});
  const centre = (el: Element) => { const r = el.getBoundingClientRect(); return {x: r.left + r.width / 2, y: r.top + r.height / 2}; };
  for (const [name, hour] of [['Hour 02', 2], ['Hour 03', 3], ['Hour 07', 7], ['Hour 12', 12]] as const) {
    const tick = canvas.getByRole('button', {name});
    const c = centre(surface), t = centre(tick);
    let share = 0.95;
    let point = {clientX: 0, clientY: 0};
    let target: Element | null = null;
    do {
      point = {clientX: c.x + (t.x - c.x) * share, clientY: c.y + (t.y - c.y) * share};
      target = document.elementFromPoint(point.clientX, point.clientY);
      share -= 0.01;
    } while (share > 0.7 && !surface.contains(target));
    await expect(surface.contains(target)).toBe(true);
    await userEvent.pointer({keys: '[MouseLeft]', target, coords: point} as never);
    await expect(args.onChange).toHaveBeenLastCalledWith({hour, minute: 15, period: 'AM'});
  }
};
const transformedStory = (transform: string): Story => ({
  args: {hour: 9, minute: 15, onChange: fn()},
  decorators: [(Story) => <div style={{width: 328, margin: 80, transform}}><Story /></div>],
  play: transformedPlay,
});

/** Web: a press on the dial surface lands on the right number under a rotated ancestor. */
export const SurfacePressRotated: Story = transformedStory('rotate(10deg)');
/** The same turned a quarter. */
export const SurfacePressQuarterTurn: Story = transformedStory('rotate(90deg)');
/** The same under an ancestor scaled more in one direction than the other. */
export const SurfacePressUnevenScale: Story = transformedStory('scale(0.7, 1)');
/** The same enlarged: the band around the numbers grows with the dial. */
export const SurfacePressEnlarged: Story = transformedStory('scale(1.5)');

/** Web: 12 is at the top of the 12-hour dial and 3 to the right, as on a clock. */
export const TwelveOnTop: Story = {
  play: async ({canvas}) => {
    const centre = (name: string) => {
      const r = canvas.getByRole('button', {name}).getBoundingClientRect();
      return {x: r.left + r.width / 2, y: r.top + r.height / 2};
    };
    await expect(Math.abs(centre('Hour 12').x - centre('Hour 06').x)).toBeLessThan(1);
    await expect(centre('Hour 12').y).toBeLessThan(centre('Hour 06').y);
    await expect(centre('Hour 03').x).toBeGreaterThan(centre('Hour 09').x);
    await expect(Math.abs(centre('Hour 03').y - centre('Hour 09').y)).toBeLessThan(1);
  },
};

/** An hour the old clock could not show, like 15 on `h12`, is read again from the props when `hourCycle` changes. */
export const SwitchHourCycle: Story = {
  args: {hour: 15, minute: 45},
  render: (args) => {
    const [cycle, setCycle] = React.useState<'h12' | 'h23'>('h12');
    return (<>
      <TimePicker {...args} hourCycle={cycle} />
      <button type="button" onClick={() => setCycle('h23')}>Use 24 hours</button>
    </>);
  },
  play: async ({canvas, userEvent}) => {
    await expect(canvas.getByRole('button', {name: 'Select hour, currently 12'})).toBeInTheDocument();
    await userEvent.click(canvas.getByRole('button', {name: 'Use 24 hours'}));
    await expect(canvas.getByRole('button', {name: 'Select hour, currently 15'})).toBeInTheDocument();
  },
};

/** A time the user picked is carried to the other clock, without being reported again. */
export const SwitchHourCycleKeepsPick: Story = {
  ...SwitchHourCycle,
  args: {hour: 9, minute: 45, onChange: fn()},
  play: async ({args, canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Hour 03'}));
    await userEvent.click(canvas.getByRole('button', {name: 'PM'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Use 24 hours'}));
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Select hour, currently 15'})).toBeInTheDocument());
    await expect(args.onChange).toHaveBeenCalledTimes(2);
  },
};

/** The same when the parent stores what `onChange` reports, and back again. */
export const SwitchHourCycleControlled: Story = {
  args: {onChange: fn()},
  render: (args) => {
    const [cycle, setCycle] = React.useState<'h12' | 'h23'>('h23');
    const [v, setV] = React.useState({hour: 9, minute: 45, period: 'AM'});
    return (<>
      <TimePicker {...args} hourCycle={cycle} hour={v.hour} minute={v.minute} period={v.period as 'AM' | 'PM'} onChange={(t) => { setV(t); args.onChange?.(t); }} />
      <button type="button" onClick={() => setCycle(cycle === 'h23' ? 'h12' : 'h23')}>Switch clock</button>
    </>);
  },
  play: async ({args, canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Hour 15'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Switch clock'}));
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Select hour, currently 03'})).toBeInTheDocument());
    await expect(canvas.getByRole('button', {name: 'PM'})).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(canvas.getByRole('button', {name: 'Switch clock'}));
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Select hour, currently 15'})).toBeInTheDocument());
    await expect(args.onChange).toHaveBeenCalledTimes(1);
  },
};

/** Other wording, standing in for a translation. */
const WORDING = {
  card: 'Pick a moment', hour: 'Hours', minute: 'Minutes', selectHour: 'Change hours', selectMinute: 'Change minutes',
  unitButton: (label: string, value: string) => `${value}: ${label}`, dialNumber: (label: string, value: string) => `${value} ${label}`,
  am: 'a.m.', pm: 'p.m.', toKeyboard: 'Type the time', toDial: 'Use the clock', cancel: 'Back', confirm: 'Done',
};

/** Every word comes from `labels`, in both entry modes; `period` is still reported as AM or PM. */
export const CustomLabels: Story = {
  args: {labels: WORDING, onConfirm: fn()},
  play: async ({args, canvas, userEvent}) => {
    await expect(canvas.getByRole('group', {name: 'Pick a moment'})).toBeInTheDocument();
    await expect(canvas.getByRole('group', {name: 'Hours'})).toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: '09: Change hours'})).toHaveTextContent('09');
    await expect(canvas.getByRole('button', {name: '30: Change minutes'})).toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: '03 Hours'})).toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: 'a.m.'})).toHaveTextContent('a.m.');
    await expect(canvas.getByRole('button', {name: 'Back'})).toHaveTextContent('Back');
    await userEvent.click(canvas.getByRole('button', {name: 'p.m.'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Done'}));
    await expect(args.onConfirm).toHaveBeenCalledWith({hour: 9, minute: 30, period: 'PM'});
    await userEvent.click(canvas.getByRole('button', {name: 'Type the time'}));
    await expect(canvas.getByRole('textbox', {name: 'Hours'})).toBeInTheDocument();
    await expect(canvas.getByRole('textbox', {name: 'Minutes'})).toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: 'Use the clock'})).toBeInTheDocument();
  },
};

/* A theme whose corners differ from the defaults, so a component that reads the static tokens shows up. */
function OddShapes({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  return <ThemeContext.Provider value={{...theme, shape: {...theme.shape, small: 5, largeIncreased: 11, extraLarge: 7}}}>{children}</ThemeContext.Provider>;
}
const cornerOf = (n: Element) => getComputedStyle(n).borderTopLeftRadius;
/** The card, the unit chips, the AM/PM toggle and the dial numbers take their corners from the theme. */
export const ThemeShapes: Story = {
  decorators: [(Story) => <OddShapes><Story /></OddShapes>],
  play: async ({canvas}) => {
    await expect(cornerOf(canvas.getByRole('group', {name: 'Choose a time'}))).toBe('7px');
    await expect(cornerOf(canvas.getByRole('button', {name: /Select hour/}))).toBe('5px');
    await expect(cornerOf(canvas.getByRole('button', {name: 'AM'}).parentElement!)).toBe('5px');
    await expect(cornerOf(canvas.getByRole('button', {name: 'Hour 03'}))).toBe('11px');
  },
};
/** The typed fields take theirs from the theme too. */
export const ThemeShapesInput: Story = {
  args: {mode: 'input'},
  decorators: [(Story) => <OddShapes><Story /></OddShapes>],
  play: async ({canvas}) => { await expect(cornerOf(canvas.getByRole('textbox', {name: 'Hour'}))).toBe('5px'); },
};
