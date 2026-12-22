import React from 'react';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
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
  argTypes: {locale: {control: 'select', options: ['en-US', 'en-GB', 'pt-BR']}},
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
