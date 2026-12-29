import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expectCarouselTile} from '../../testing/expectCarouselTile';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {TravelApp} from './App';

const meta = {
  title: 'Apps/Travel booking',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><TravelApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** At phone width the places carousel shows the price under the name, over media that fills the tile. */
export const FeaturedCarousel: Story = {
  args: {device: 'phone'},
  play: async ({canvasElement}) => expectCarouselTile(canvasElement, 'Featured places', /^\$[\d,]+ a night$/),
};
