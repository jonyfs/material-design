import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {ExpressiveNavBar} from './ExpressiveNavBar';
import {Icon} from '../core/Icon';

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
