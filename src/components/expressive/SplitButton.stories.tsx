import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {SplitButton} from './SplitButton';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/SplitButton',
  tags: ['autodocs'],
  component: SplitButton,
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

/** Web: the trailing half is a menu button that reports whether it is open. */
export const AriaExpanded: Story = {
  play: async ({canvasElement}) => {
    const more = await within(canvasElement).findByRole('button', {name: 'More actions'});
    await expect(more).toHaveAttribute('aria-haspopup', 'menu');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
  },
};
export const AriaExpandedOpen: Story = {
  args: {open: true},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'More actions'})).toHaveAttribute('aria-expanded', 'true');
  },
};

/** The accessible name of the trailing half can be replaced. */
export const MoreLabelOverride: Story = {
  args: {moreLabel: 'Send options'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Send options'})).toBeTruthy();
  },
};
