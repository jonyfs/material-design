import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Icon} from '../core/Icon';
import {NavigationBar, type NavDestination} from './NavigationBar';

const destinations: NavDestination[] = [
  {key: 'home', label: 'Home', icon: <Icon name="home" />, activeIcon: <Icon name="home" filled />},
  {key: 'search', label: 'Search', icon: <Icon name="search" />},
  {key: 'library', label: 'Library', icon: <Icon name="video_library" />, activeIcon: <Icon name="video_library" filled />},
  {key: 'profile', label: 'Profile', icon: <Icon name="person" />, activeIcon: <Icon name="person" filled />},
];

const meta = {
  title: 'Navigation/NavigationBar',
  component: NavigationBar,
  tags: ['autodocs'],
  args: {destinations, activeKey: 'home'},
  argTypes: {activeKey: {control: 'select', options: destinations.map((d) => d.key)}},
  render: (args) => {
    const [key, setKey] = React.useState(args.activeKey);
    React.useEffect(() => setKey(args.activeKey), [args.activeKey]);
    return <NavigationBar {...args} activeKey={key} onChange={setKey} />;
  },
} satisfies Meta<typeof NavigationBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ThreeDestinations: Story = {args: {destinations: destinations.slice(0, 3)}};
export const FiveDestinations: Story = {
  args: {destinations: [...destinations, {key: 'more', label: 'More', icon: <Icon name="more_horiz" />}]},
};
