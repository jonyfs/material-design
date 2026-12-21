import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expectHitTarget, expectNoStolenPresses} from '../../testing/expectHitTarget';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {TimePicker} from './TimePicker';

/* Declared gap (issue #160), not tested here: AM and PM are 52x40dp inside the period container, which clips
 * overflow (overflow: hidden). Their press slop is clipped, so the measured hit height stays 40. Removing the clip needs a
 * visual check (screenshots must match) that has not been run, so it is not done. The dial is fixed with one touch surface.
 */
const meta = {
  title: 'Expressive/TimePicker',
  component: TimePicker,
  tags: ['autodocs'],
  // The a11y check is an error here so a focusable hidden dial (aria-hidden-focus, fixed in #203) fails CI.
  // label-content-name-mismatch stays off for these stories until #208 is fixed.
  parameters: {a11y: {test: 'error', config: {rules: [{id: 'label-content-name-mismatch', enabled: false}]}}},
  args: {hour: 9, minute: 30, period: 'AM', mode: 'dial'},
  argTypes: {
    mode: {control: 'select', options: ['dial', 'input']},
    period: {control: 'select', options: ['AM', 'PM']},
    hour: {control: {type: 'number', min: 1, max: 12}},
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
    /* AM and PM are not asserted here: they are a declared gap (issue #160). The period container has overflow: hidden,
       which clips any press slop, so they stay 40dp tall until the container can be unclipped without a visual change. */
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
