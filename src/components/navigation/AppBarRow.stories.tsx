import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Icon} from '../core/Icon';
import {AppBarRow, type AppBarAction} from './AppBarRow';
import {rtl} from './storyFrames';

const actions: AppBarAction[] = [
  {key: 'search', label: 'Search', icon: <Icon name="search" />},
  {key: 'star', label: 'Star', icon: <Icon name="star" />},
  {key: 'archive', label: 'Archive', icon: <Icon name="archive" />},
  {key: 'delete', label: 'Delete', icon: <Icon name="delete" />},
  {key: 'share', label: 'Share', icon: <Icon name="share" />, disabled: true},
];

const meta = {
  title: 'Navigation/AppBarRow',
  tags: ['autodocs'],
  component: AppBarRow,
  args: {actions},
  argTypes: {labels: {control: 'object'}},
  decorators: [(Story) => <View style={{width: 200, maxWidth: '100%', minHeight: 260}}><Story /></View>],
} satisfies Meta<typeof AppBarRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** 200dp: three of the five actions fit, the rest sit behind the overflow button. */
export const Default: Story = {};
export const AllFit: Story = {args: {actions: actions.slice(0, 3)}};
export const Rtl: Story = {decorators: [rtl]};
export const CustomOverflowLabel: Story = {args: {labels: {overflow: 'More options'}}};
