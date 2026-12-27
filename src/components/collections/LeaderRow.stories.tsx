import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn} from 'storybook/test';
import {View} from '../../rn';
import {LeaderRow} from './LeaderRow';

const meta = {
  title: 'Collections/LeaderRow',
  tags: ['autodocs'],
  component: LeaderRow,
  args: {label: 'Cut and finish', value: '$32'},
  argTypes: {
    label: {control: 'text'},
    value: {control: 'text'},
    accessibilityLabel: {control: 'text'},
    radius: {control: {type: 'number', min: 0, max: 28, step: 2}},
    onPress: {control: false},
  },
  decorators: [(Story) => <View style={{width: 320}}><Story /></View>],
} satisfies Meta<typeof LeaderRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({canvas}) => {
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvas.getByText('$32')).toBeVisible();
  },
};

export const Pressable: Story = {
  args: {onPress: fn()},
  play: async ({args, canvas, userEvent}) => {
    const row = canvas.getByRole('button', {name: 'Cut and finish, $32'});
    await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
    await userEvent.click(row);
    await expect(args.onPress).toHaveBeenCalledOnce();
  },
};

/** A long label wraps; the value stays whole inside the row. */
export const LongLabel: Story = {
  args: {label: 'Full colour, cut, beard trim and a hot towel finish', value: '$128'},
  play: async ({canvas}) => {
    const value = canvas.getByText('$128');
    const row = value.parentElement!.getBoundingClientRect();
    await expect(value.getBoundingClientRect().right).toBeLessThanOrEqual(row.right);
    await expect(canvas.getByText(/^Full colour/).getBoundingClientRect().height).toBeGreaterThan(value.getBoundingClientRect().height);
  },
};

export const MenuBoard: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <View>
      <LeaderRow label="Cut" value="$24" />
      <LeaderRow label="Beard trim" value="$14" />
      <LeaderRow label="Cut and beard" value="$34" />
    </View>
  ),
};
