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
  args: {segments, selected: ['week'], accessibilityLabel: 'Calendar range', multiSelect: false, disabled: false},
  argTypes: {multiSelect: {control: 'boolean'}, disabled: {control: 'boolean'}},
  render: (args) => {
    const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
    React.useEffect(() => setSel(args.selected ?? []), [args.selected]);
    return <SegmentedButton {...args} selected={sel} onChange={setSel} />;
  },
} satisfies Meta<typeof SegmentedButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const MultiSelect: Story = {args: {multiSelect: true, accessibilityLabel: 'Visible ranges', selected: ['day', 'month']}};
export const WithIcons: Story = {
  args: {
    segments: [
      {key: 'list', label: 'List', icon: 'list'},
      {key: 'grid', label: 'Grid', icon: 'grid_view'},
    ],
    selected: ['list'],
    accessibilityLabel: 'View mode',
  },
};
/**
 * Icons with short labels. Every segment has a `label`: it is the segment's only accessible name, so an
 * icon-only segment would be an unnamed radio. The group itself is named by `accessibilityLabel`.
 * The selected segment shows a check in place of its icon.
 */
export const IconsWithLabels: Story = {
  args: {
    segments: [
      {key: 'left', label: 'Left', icon: 'format_align_left'},
      {key: 'center', label: 'Center', icon: 'format_align_center'},
      {key: 'right', label: 'Right', icon: 'format_align_right'},
    ],
    selected: ['left'],
    accessibilityLabel: 'Text alignment',
  },
};
export const Disabled: Story = {args: {disabled: true}};
