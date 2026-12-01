import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {SwipeableRow} from './SwipeableRow';
import {ThemedText} from './StoryText';

const row = (
  <View style={{padding: 16}}>
    <ThemedText>Swipe this row to reveal actions</ThemedText>
  </View>
);

const meta = {
  title: 'Collections/SwipeableRow',
  tags: ['autodocs'],
  component: SwipeableRow,
  args: {
    children: row,
    showMore: false,
    actions: [{key: 'archive', label: 'Archive', icon: 'archive'}],
  },
  argTypes: {showMore: {control: 'boolean'}, rtl: {control: 'boolean'}},
} satisfies Meta<typeof SwipeableRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Destructive: Story = {
  args: {actions: [{key: 'archive', label: 'Archive', icon: 'archive'}, {key: 'delete', label: 'Delete', icon: 'delete', destructive: true}]},
};
export const WithMore: Story = {args: {showMore: true}};
export const StatefulActions: Story = {
  render: (args) => {
    const [log, setLog] = React.useState('No action yet');
    return (
      <View style={{gap: 12}}>
        <SwipeableRow
          {...args}
          actions={[
            {key: 'pin', label: 'Pin', icon: 'push_pin', onPress: () => setLog('Pinned')},
            {key: 'delete', label: 'Delete', icon: 'delete', destructive: true, onPress: () => setLog('Deleted')},
          ]}
        />
        <ThemedText>{log}</ThemedText>
      </View>
    );
  },
};
export const LongLabels: Story = {
  args: {actions: [{key: 'done', label: 'Mark as done', icon: 'check'}, {key: 'delete', label: 'Delete forever', icon: 'delete', destructive: true}]},
};
/** Right-to-left: drag toward the right to reveal the actions, which sit on the left. `rtl` mirrors the swipe; `dir="rtl"` on the wrapper mirrors the layout. */
export const RightToLeft: Story = {
  args: {rtl: true, actions: [{key: 'archive', label: 'Archive', icon: 'archive'}, {key: 'delete', label: 'Delete', icon: 'delete', destructive: true}]},
  decorators: [(Story) => <View {...({dir: 'rtl'} as object)}><Story /></View>],
};

/* The Motion toolbar global forces the shared `useReducedMotion` on: opening the row jumps to the revealed position with no spring. */
export const ReducedMotion: Story = {
  args: {showMore: true},
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: 'More actions'}));
    await expect(await c.findByRole('button', {name: 'Archive'})).toBeTruthy();
  },
};

/** The accessible name of the overflow button can be replaced. */
export const MoreLabelOverride: Story = {
  args: {showMore: true, moreLabel: 'Row options'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Row options'})).toBeTruthy();
  },
};
