import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {DatePicker, DateRangePicker} from './DatePicker';
import {expect, fn, userEvent, within} from 'storybook/test';

const meta = {
  title: 'Expressive/DatePicker',
  component: DatePicker,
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
