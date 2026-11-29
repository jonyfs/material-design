import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {SplitButton} from './SplitButton';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/SplitButton',
  component: SplitButton,
  tags: ['autodocs'],
  args: {label: 'Send', variant: 'filled', open: false, disabled: false},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'tonal', 'elevated', 'outlined']},
    open: {control: 'boolean'},
    disabled: {control: 'boolean'},
    onPress: {action: 'press'},
    onToggle: {action: 'toggle'},
  },
} satisfies Meta<typeof SplitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Tonal: Story = {args: {variant: 'tonal'}};
export const Elevated: Story = {args: {variant: 'elevated'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const WithIcon: Story = {args: {icon: <Icon name="send" />}};
export const Open: Story = {args: {open: true}};
export const Disabled: Story = {args: {disabled: true}};
export const Interactive: Story = {
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    return <SplitButton {...args} open={open} onToggle={() => setOpen((o) => !o)} />;
  },
};
