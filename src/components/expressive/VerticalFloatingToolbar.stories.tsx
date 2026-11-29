import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {IconButton} from '../buttons/IconButton';
import {Fab} from '../buttons/Fab';
import {Icon} from '../core/Icon';
import {VerticalFloatingToolbar, VerticalToolbarDivider} from './VerticalFloatingToolbar';
import {rtl} from '../navigation/storyFrames';

const actions = (
  <>
    <IconButton size={48} accessibilityLabel="Bold" icon={<Icon name="format_bold" />} />
    <IconButton size={48} accessibilityLabel="Italic" icon={<Icon name="format_italic" />} />
    <VerticalToolbarDivider />
    <IconButton size={48} accessibilityLabel="Share" icon={<Icon name="share" />} />
  </>
);

const meta = {
  title: 'Expressive/VerticalFloatingToolbar',
  component: VerticalFloatingToolbar,
  tags: ['autodocs'],
  args: {accessibilityLabel: 'Editing tools', vibrant: false, children: actions},
  argTypes: {vibrant: {control: 'boolean'}, accessibilityLabel: {control: 'text'}},
} satisfies Meta<typeof VerticalFloatingToolbar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Vibrant: Story = {args: {vibrant: true}};
export const WithFab: Story = {args: {fab: <Fab size="medium" variant="primary" accessibilityLabel="Add" icon={<Icon name="add" />} />}};
export const Rtl: Story = {decorators: [rtl]};
