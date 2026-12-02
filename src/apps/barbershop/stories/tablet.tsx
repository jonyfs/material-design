/* Tablet story objects of the Barber Suite (story IDs stay under the title Apps/Barber Suite in BarberSuite.stories.tsx). */
import type {Args} from './support';
import {weekStripGap, ownerArgs, barberArgs, barberTabArgs, frontArgs, frontSmoke} from './support';
import type {StoryObj} from '@storybook/react-native-web-vite';

type Story = StoryObj<Args>;

export const Tablet: Story = {
  parameters: weekStripGap, args: {device: 'tablet'}};

export const OwnerTablet: Story = {args: {...ownerArgs, device: 'tablet'}};

export const BarberTablet: Story = {name: 'Barber: tablet', args: {...barberArgs, device: 'tablet'}};

export const BarberQueueTablet: Story = {name: 'Barber queue: tablet', args: barberTabArgs('queue', {device: 'tablet'})};

export const BarberClientsTablet: Story = {name: 'Barber clients: tablet', args: barberTabArgs('clients', {device: 'tablet'})};

export const BarberMeTablet: Story = {name: 'Barber me: tablet', args: barberTabArgs('me', {device: 'tablet'})};

export const FrontDeskTablet: Story = {args: {...frontArgs, device: 'tablet'}, play: frontSmoke};
