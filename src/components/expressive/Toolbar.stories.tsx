import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Toolbar, ToolbarDivider} from './Toolbar';
import {IconButton} from '../buttons/IconButton';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/Toolbar',
  component: Toolbar,
  tags: ['autodocs'],
  args: {vibrant: false},
  argTypes: {vibrant: {control: 'boolean'}},
  render: (args) => (
    <Toolbar {...args}>
      <IconButton variant="standard" icon={<Icon name="format_bold" />} accessibilityLabel="Bold" />
      <IconButton variant="standard" icon={<Icon name="format_italic" />} accessibilityLabel="Italic" />
      <IconButton variant="standard" icon={<Icon name="format_underlined" />} accessibilityLabel="Underline" />
      <ToolbarDivider />
      <IconButton variant="standard" icon={<Icon name="link" />} accessibilityLabel="Link" />
      <IconButton variant="standard" icon={<Icon name="more_vert" />} accessibilityLabel="More" />
    </Toolbar>
  ),
} satisfies Meta<typeof Toolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Vibrant: Story = {args: {vibrant: true}};
