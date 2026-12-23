import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {ExpressiveNavBar} from './ExpressiveNavBar';
import {Icon} from '../core/Icon';
import {shape} from '../../theme/tokens.js';
import {expectIconOnPill} from '../../testing/expectIconOnPill';

const destinations = [
  {key: 'home', label: 'Home', icon: <Icon name="home" />},
  {key: 'search', label: 'Search', icon: <Icon name="search" />},
  {key: 'library', label: 'Library', icon: <Icon name="video_library" />},
  {key: 'profile', label: 'Profile', icon: <Icon name="person" />},
];

const meta = {
  title: 'Expressive/ExpressiveNavBar',
  component: ExpressiveNavBar,
  tags: ['autodocs'],
  args: {destinations, activeKey: 'home'},
  argTypes: {
    activeKey: {control: 'select', options: destinations.map((d) => d.key)},
    onChange: {action: 'change'},
  },
} satisfies Meta<typeof ExpressiveNavBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Interactive: Story = {
  render: (args) => {
    const [key, setKey] = React.useState('home');
    return <ExpressiveNavBar {...args} activeKey={key} onChange={setKey} />;
  },
};
export const ThreeDestinations: Story = {args: {destinations: destinations.slice(0, 3), activeKey: 'search'}};

/** Web: a nav landmark with the current destination as aria-current=page, not a tab. */
export const AriaCurrent: Story = {
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(await c.findByRole('navigation')).toBeTruthy();
    const items = await c.findAllByRole('button');
    await expect(items[0]).toHaveAttribute('aria-current', 'page');
    await expect(items[1]).not.toHaveAttribute('aria-current');
    await expect(c.queryByRole('tab')).toBeNull();
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[1], {radius: shape.full});
  },
};

/** Dark mode: the active icon sits on the primary pill, so it must be tinted onPrimary (it was onSurfaceVariant, about 1:1) and be 24dp. */
export const ActiveIconDark: Story = {
  globals: {mode: 'dark'},
  play: async ({canvasElement}) => {
    const items = await within(canvasElement).findAllByRole('button');
    await expectIconOnPill(items[0]);
  },
};

/** Web: the selected pill (primary fill) gets a focus ring readable against what surrounds it. */
export const StateLayersSelectedPill: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(1));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[0], {radius: shape.full});
  },
};

/** `accessibilityLabel` names the landmark, so two navigation landmarks on a screen can be told apart. */
export const Named: Story = {
  args: {accessibilityLabel: 'Sections'},
  play: async ({canvasElement}) => {
    await expect(canvasElement.querySelector('[role="navigation"]')).toHaveAccessibleName('Sections');
  },
};
