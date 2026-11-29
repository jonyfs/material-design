import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {IconButton} from './IconButton';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Buttons/IconButton',
  component: IconButton,
  tags: ['autodocs'],
  args: {variant: 'standard', icon: <Icon name="favorite" />, accessibilityLabel: 'Add to favorites'},
  argTypes: {
    variant: {control: 'select', options: ['standard', 'filled', 'tonal', 'outlined']},
    disabled: {control: 'boolean'},
    selected: {control: 'boolean'},
    size: {control: 'number'},
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const Tonal: Story = {args: {variant: 'tonal'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const Disabled: Story = {args: {variant: 'filled', disabled: true}};
export const Selected: Story = {args: {variant: 'filled', selected: true}};

export const Toggle: Story = {
  args: {variant: 'tonal', selectedIcon: <Icon name="favorite" filled />},
  render: (args) => {
    const [selected, setSelected] = React.useState(false);
    return <IconButton {...args} selected={selected} onPress={() => setSelected((s) => !s)} />;
  },
};
