import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expectIconSize} from '../../testing/expectIconSize';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {ShortNavigationBar} from './ShortNavigationBar';
import {Icon} from '../core/Icon';

const items = [
  {key: 'home', label: 'Home', icon: <Icon name="home" />},
  {key: 'explore', label: 'Explore', icon: <Icon name="explore" />},
  {key: 'saved', label: 'Saved', icon: <Icon name="bookmark" />},
];

const meta = {
  title: 'Expressive/ShortNavigationBar',
  tags: ['autodocs'],
  component: ShortNavigationBar,
  args: {items, activeKey: 'home', arrangement: 'equal-weight'},
  argTypes: {
    arrangement: {control: 'select', options: ['equal-weight', 'centered']},
    activeKey: {control: 'select', options: items.map((i) => i.key)},
    onChange: {action: 'change'},
  },
} satisfies Meta<typeof ShortNavigationBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Centered: Story = {args: {arrangement: 'centered'}};
export const Interactive: Story = {
  render: (args) => {
    const [key, setKey] = React.useState('home');
    return <ShortNavigationBar {...args} activeKey={key} onChange={setKey} />;
  },
};

/** Web: a nav landmark with exactly one aria-current=page destination, and no tab role. */
export const AriaCurrent: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[aria-current="page"]')).toHaveLength(1));
    await expect(canvasElement.querySelector('[role="navigation"]')).not.toBeNull();
    await expect(canvasElement.querySelector('[role="tab"]')).toBeNull();
  },
};

/** Web: every destination icon is 24dp, not the 14px default of an untinted glyph. */
export const IconSize: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    await expectIconSize(canvasElement, 24);
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[1]);
  },
};

/** `accessibilityLabel` names the landmark, so two navigation landmarks on a screen can be told apart. */
export const Named: Story = {
  args: {accessibilityLabel: 'Sections'},
  play: async ({canvasElement}) => {
    await expect(canvasElement.querySelector('[role="navigation"]')).toHaveAccessibleName('Sections');
  },
};
