import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {Carousel, CenteredHeroCarousel, UncontainedCarousel} from './Carousel';

const tile = (c: string) => <View style={{flex: 1, backgroundColor: c}} />;
const items = [
  {key: 'a', label: 'Mountain trail', supporting: '12 km hike', media: tile('#8fb996')},
  {key: 'b', label: 'Harbor sunrise', supporting: 'Golden hour', media: tile('#f4d58d')},
  {key: 'c', label: 'City lights', supporting: 'Night walk', media: tile('#9db4d9')},
  {key: 'd', label: 'Desert dunes', supporting: 'Day trip', media: tile('#e6b8a2')},
  {key: 'e', label: 'Quiet forest', supporting: 'Weekend', media: tile('#b5d6b2')},
];

const meta = {
  title: 'Expressive/Carousel',
  tags: ['autodocs'],
  component: Carousel,
  args: {items, variant: 'multi-browse', label: 'Travel ideas'},
  argTypes: {
    variant: {control: 'select', options: ['multi-browse', 'hero', 'uncontained']},
    onSelect: {action: 'select'},
  },
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Hero: Story = {args: {variant: 'hero'}};
export const Uncontained: Story = {args: {variant: 'uncontained'}};
export const HeroHelper: Story = {render: (args) => <CenteredHeroCarousel {...args} />};
export const UncontainedHelper: Story = {render: (args) => <UncontainedCarousel {...args} />};
export const CaptionOnly: Story = {args: {items: items.map(({media, ...r}) => r)}};
