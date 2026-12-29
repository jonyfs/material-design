import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {expectCarouselTile} from '../../testing/expectCarouselTile';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {HomesApp} from './App';

const meta = {
  title: 'Apps/Real estate',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><HomesApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** A home with one bedroom and one bathroom reads in the singular. */
export const OneBedroomListing: Story = {
  name: 'Listing: one bedroom',
  args: {device: 'phone'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: 'View Harbor loft'}));
    await expect(await c.findByText(/^1 bedroom · 1 bathroom · /)).toBeInTheDocument();
  },
};

/** At phone width the homes carousel shows the price under the name, over media that fills the tile. */
export const FeaturedCarousel: Story = {
  args: {device: 'phone'},
  play: async ({canvasElement}) => expectCarouselTile(canvasElement, 'Featured homes', /^\$[\d,]+$/),
};
