import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {TimePicker} from './TimePicker';

const meta = {
  title: 'Expressive/TimePicker',
  component: TimePicker,
  tags: ['autodocs'],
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

export const Dial: Story = {};
export const Input: Story = {args: {mode: 'input'}};
export const Afternoon: Story = {args: {hour: 3, minute: 45, period: 'PM'}};
export const Interactive: Story = {
  render: (args) => {
    const [v, setV] = React.useState({hour: 9, minute: 30, period: 'AM'});
    return <TimePicker {...args} hour={v.hour} minute={v.minute} period={v.period as 'AM' | 'PM'} onChange={setV} />;
  },
};
