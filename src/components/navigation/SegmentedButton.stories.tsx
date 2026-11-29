import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {SegmentedButton} from './SegmentedButton';

const segments = [
  {key: 'day', label: 'Day'},
  {key: 'week', label: 'Week'},
  {key: 'month', label: 'Month'},
];

const meta = {
  title: 'Navigation/SegmentedButton',
  component: SegmentedButton,
  tags: ['autodocs'],
  args: {segments, selected: ['week'], multiSelect: false, disabled: false},
  argTypes: {multiSelect: {control: 'boolean'}, disabled: {control: 'boolean'}},
  render: (args) => {
    const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
    React.useEffect(() => setSel(args.selected ?? []), [args.selected]);
    return <SegmentedButton {...args} selected={sel} onChange={setSel} />;
  },
} satisfies Meta<typeof SegmentedButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SingleSelect: Story = {};
export const MultiSelect: Story = {args: {multiSelect: true, selected: ['day', 'month']}};
export const WithIcons: Story = {
  args: {
    segments: [
      {key: 'list', label: 'List', icon: 'list'},
      {key: 'grid', label: 'Grid', icon: 'grid_view'},
    ],
    selected: ['list'],
  },
};
export const IconOnly: Story = {
  args: {
    segments: [
      {key: 'left', icon: 'format_align_left'},
      {key: 'center', icon: 'format_align_center'},
      {key: 'right', icon: 'format_align_right'},
    ],
    selected: ['left'],
  },
};
export const Disabled: Story = {args: {disabled: true}};
