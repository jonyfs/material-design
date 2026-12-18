import React from 'react';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {expect, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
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
