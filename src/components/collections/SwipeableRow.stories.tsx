import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Animated} from 'react-native';
import {expect, within} from 'storybook/test';
import {countAnimated, wait} from '../../testing/motionProbe';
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

let spy: ReturnType<typeof countAnimated>;
const spyAnimated = () => { spy = countAnimated(Animated, ['spring']); return spy.restore; };
const rowLeft = (c: ReturnType<typeof within>) => c.getByText('Swipe this row to reveal actions').getBoundingClientRect().left;

/* The Motion toolbar global forces the shared `useReducedMotion` on: the row is at its end offset right after the gesture, with no spring frame in between. */
export const ReducedMotion: Story = {
  args: {showMore: true},
  globals: {motion: 'reduced'},
  beforeEach: spyAnimated,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const before = rowLeft(c);
    (await c.findByRole('button', {name: 'More actions'})).click();
    await wait(50);
    const now = rowLeft(c);
    await expect(before - now).toBe(72);
    await wait(250);
    await expect(rowLeft(c)).toBe(now);
    await expect(spy.calls.spring).toBe(0);
  },
};

/* Control: under full motion the same gesture goes through a spring. */
export const SpringsUnderFullMotion: Story = {
  args: {showMore: true},
  globals: {motion: 'full'},
  beforeEach: spyAnimated,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    (await c.findByRole('button', {name: 'More actions'})).click();
    await expect(spy.calls.spring).toBeGreaterThan(0);
  },
};

/** The accessible name of the overflow button can be replaced. */
export const MoreLabelOverride: Story = {
  args: {showMore: true, moreLabel: 'Row options'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Row options'})).toBeTruthy();
  },
};
