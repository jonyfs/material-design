import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ShortNavigationBar} from './ShortNavigationBar';
import {Icon} from '../core/Icon';

const items = [
  {key: 'home', label: 'Home', icon: <Icon name="home" />},
  {key: 'explore', label: 'Explore', icon: <Icon name="explore" />},
  {key: 'saved', label: 'Saved', icon: <Icon name="bookmark" />},
];

const meta = {
  title: 'Expressive/ShortNavigationBar',
  component: ShortNavigationBar,
  tags: ['autodocs'],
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
