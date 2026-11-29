import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {DatePicker, DateRangePicker} from './DatePicker';

const meta = {
  title: 'Expressive/DatePicker',
  component: DatePicker,
  tags: ['autodocs'],
  args: {value: '2026-06-15', month: 5, year: 2026, mode: 'calendar', locale: 'en-US', firstDayOfWeek: 0},
  argTypes: {
    mode: {control: 'select', options: ['calendar', 'input']},
    range: {control: 'boolean'},
    firstDayOfWeek: {control: 'select', options: [0, 1]},
    onChange: {action: 'change'},
    onCancel: {action: 'cancel'},
    onConfirm: {action: 'confirm'},
  },
} satisfies Meta<typeof DatePicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const InputMode: Story = {args: {mode: 'input'}};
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
export const Interactive: Story = {
  render: (args) => {
    const [sel, setSel] = React.useState<{start: string | null; end: string | null}>({start: '2026-06-15', end: null});
    return <DatePicker {...args} value={sel.start ?? undefined} onChange={setSel} />;
  },
};
