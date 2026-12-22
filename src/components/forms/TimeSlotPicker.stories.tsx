import React from 'react';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {expect, fn, waitFor, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {contrastRatio} from '../stateLayer-core.js';
import {FALLBACK_THEME} from '../../theme/ThemeContext';
import {TimeSlotPicker} from './TimeSlotPicker';

const slots = ['09:00', '09:30', '10:00', '10:30', '11:30', '13:00', '14:30', '15:00', '17:30', '18:00', '19:30'].map((t, i) => ({
  start: '2030-01-15T' + t + ':00Z',
  available: i % 4 !== 3,
}));

const meta = {
  title: 'Forms/TimeSlotPicker',
  tags: ['autodocs'],
  component: TimeSlotPicker,
  args: {slots, timeZone: 'UTC', locale: 'en-GB'},
  argTypes: {timeZone: {control: 'select', options: ['UTC', 'America/Sao_Paulo', 'America/New_York']}, locale: {control: 'select', options: ['en-GB', 'en-US', 'pt-BR']}},
  render: (args) => {
    const [sel, setSel] = React.useState<string | undefined>(args.selected);
    React.useEffect(() => setSel(args.selected), [args.selected]);
    return <TimeSlotPicker {...args} selected={sel} onSelect={setSel} />;
  },
} satisfies Meta<typeof TimeSlotPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** A taken slot follows the M3 disabled tones with no root opacity (#210): its outline is on-surface at 12%
 *  on a sibling layer and its struck-through time is on-surface at 38%. */
export const Taken: Story = {
  decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const taken = (await within(canvasElement).findAllByRole('radio')).find((r) => r.getAttribute('aria-disabled') === 'true')!;
    const {content, container} = await expectDisabledTones(taken, {content: 1, container: 1});
    const on = toneOf(canvasElement, 'onSurface');
    await expect(getComputedStyle(content[0]).color).toBe(on);
    await expect(getComputedStyle(container[0]).borderTopColor).toBe(on);
  },
};
export const Preselected: Story = {args: {selected: slots[2].start}};
export const AmericanLocale: Story = {args: {locale: 'en-US'}};
export const ShopTimeZone: Story = {args: {timeZone: 'America/Sao_Paulo'}};
export const MorningAndAfternoonOnly: Story = {args: {slots: slots.slice(0, 8)}};
export const Empty: Story = {args: {slots: []}};
export const NothingFree: Story = {args: {slots: slots.map((s) => ({...s, available: false}))}};

const stopsIn = (radios: HTMLElement[]) => radios.filter((r) => r.getAttribute('tabindex') === '0');
/** The three parts of the day share one selection, so they are one radio group: one Tab stop, arrows run through every free time in reading order (skipping taken ones, across the headings) and select it. */
export const RovingFocus: Story = {
  args: {selected: slots[2]!.start},
  play: async ({canvas, userEvent, step}) => {
    const radios = canvas.getAllByRole('radio');
    const time = (t: string) => canvas.getByRole('radio', {name: t});
    await expect(canvas.getAllByRole('radiogroup')).toHaveLength(1);
    await expect(canvas.getByRole('radiogroup', {name: 'Start time'})).toBeVisible();
    await expect(canvas.getByRole('group', {name: 'Afternoon'})).toBeVisible();
    await step('the chosen time is the only tab stop', async () => {
      await expect(stopsIn(radios)).toEqual([time('10:00')]);
      await userEvent.tab();
      await expect(time('10:00')).toHaveFocus();
    });
    await step('arrows skip the taken 10:30 and cross into the afternoon', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect(time('11:30')).toHaveFocus();
      await userEvent.keyboard('{ArrowDown}');
      await expect(time('13:00')).toHaveFocus();
      await waitFor(() => expect(time('13:00')).toHaveAttribute('aria-checked', 'true'));
      await expect(radios.filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(1);
      await userEvent.keyboard('{ArrowUp}');
      await expect(time('11:30')).toHaveFocus();
    });
    await step('Home and End reach the first and last free times, and arrows wrap', async () => {
      await userEvent.keyboard('{End}');
      await expect(time('19:30')).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      await expect(time('09:00')).toHaveFocus();
    });
    await step('Tab leaves the whole picker', async () => {
      await userEvent.tab();
      await expect(radios).not.toContain(document.activeElement);
      await expect(stopsIn(radios)).toEqual([time('09:00')]);
    });
  },
};
/** With no choice yet, or a choice that has been taken since, Tab still enters on the first free time and selects nothing by itself. */
export const TabStopWithoutChoice: Story = {
  args: {slots: slots.map((s, i) => ({...s, available: i > 1})), selected: slots[0]!.start, onSelect: fn()},
  render: (args) => <TimeSlotPicker {...args} />,
  play: async ({args, canvas, userEvent}) => {
    await expect(stopsIn(canvas.getAllByRole('radio'))).toEqual([canvas.getByRole('radio', {name: '10:00'})]);
    await userEvent.tab();
    await expect(canvas.getByRole('radio', {name: '10:00'})).toHaveFocus();
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};
/** Focus landing on a taken time does not take the group's tab stop away. */
export const TakenSlotFocus: Story = {
  play: async ({canvas}) => {
    const radios = canvas.getAllByRole('radio');
    radios[3]!.focus();
    /* Let the focus handler's state update render before reading the tab stops. */
    await new Promise((r) => setTimeout(r, 50));
    await expect(stopsIn(radios)).toEqual([radios[0]]);
  },
};
/** A free time is outlined with the outline role, which reaches the 3:1 a control boundary needs. */
export const OutlineContrast: Story = {
  play: async ({canvas}) => {
    const border = getComputedStyle(canvas.getByRole('radio', {name: '09:00'})).borderTopColor;
    await expect(contrastRatio(border, FALLBACK_THEME.colors.surface)).toBeGreaterThanOrEqual(3);
  },
};
/** Web: a free time shows the shared hover, focus and pressed layer. */
export const StateLayers: Story = {
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: '09:30'}), {programmaticFocus: true}),
};
/** The chosen time shows it in the on-colour of its fill. */
export const StateLayersSelected: Story = {
  args: {selected: slots[2]!.start},
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: '10:00'}), {programmaticFocus: true}),
};
/** First and last times taken: Home, End and the arrows stay on the free ones. */
export const TakenAtTheEdges: Story = {
  args: {slots: slots.map((s, i) => ({...s, available: i > 0 && i < slots.length - 1 && i % 4 !== 3}))},
  play: async ({canvas, userEvent}) => {
    const time = (t: string) => canvas.getByRole('radio', {name: t});
    await userEvent.tab();
    await expect(time('09:30')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(time('18:00')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(time('09:30')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(time('18:00')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(time('09:30')).toHaveFocus();
    await expect(time('09:30')).toHaveAttribute('aria-checked', 'true');
  },
};
/** One free time: every arrow keeps focus there and selects it, never a taken one. */
export const OneFreeTime: Story = {
  args: {slots: slots.map((s, i) => ({...s, available: i === 5})), onSelect: fn()},
  render: (args) => <TimeSlotPicker {...args} />,
  play: async ({args, canvas, userEvent}) => {
    const free = canvas.getByRole('radio', {name: '13:00'});
    await userEvent.tab();
    for (const key of ['{ArrowRight}', '{ArrowLeft}', '{ArrowDown}', '{ArrowUp}', '{Home}', '{End}']) {
      await userEvent.keyboard(key);
      await expect(free).toHaveFocus();
    }
    await expect(new Set((args.onSelect as ReturnType<typeof fn>).mock.calls.flat())).toEqual(new Set([slots[5]!.start]));
  },
};
