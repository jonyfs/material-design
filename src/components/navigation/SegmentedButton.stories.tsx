import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {SegmentedButton} from './SegmentedButton';
import {narrow, narrowRtl} from './storyFrames';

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
/** Icons with short labels. The selected segment shows a check in place of its icon. */
export const IconsWithLabels: Story = {
  args: {
    segments: [
      {key: 'left', label: 'Left', icon: 'format_align_left'},
      {key: 'center', label: 'Center', icon: 'format_align_center'},
      {key: 'right', label: 'Right', icon: 'format_align_right'},
    ],
    selected: ['left'],
  },
};
export const Disabled: Story = {args: {disabled: true}};

/** Icon-only segments name themselves with `accessibilityLabel`; nothing is visible but the glyph. */
export const IconOnly: Story = {
  args: {
    segments: [
      {key: 'list', icon: 'list', accessibilityLabel: 'List view'},
      {key: 'grid', icon: 'grid_view', accessibilityLabel: 'Grid view'},
    ],
    selected: ['list'],
  },
};
const longSegments = [
  {key: 'today', label: 'Today'},
  {key: 'this-week', label: 'This week'},
  {key: 'this-month', label: 'This month'},
  {key: 'custom', label: 'Custom range'},
];
/** Four two-word segments at 320dp: segments shrink and their labels wrap, so the group never leaves the screen. */
export const LongLabelsNarrow: Story = {args: {segments: longSegments, selected: ['this-week']}, decorators: [narrow]};
export const LongLabelsNarrowRtl: Story = {args: {segments: longSegments, selected: ['this-week']}, decorators: [narrowRtl]};
