import React from 'react';
import {expect, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {DeskHubApp} from './App';

const meta = {
  title: 'Apps/Coworking booking',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><DeskHubApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};
/** A day that is only partly typed cannot be booked: the field no longer shows the day picked before. */
export const PartialDay: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: 'Desk Hub'});
    await userEvent.click(within(bar).getByRole('button', {name: 'Book'}));
    await userEvent.click(await canvas.findByRole('button', {name: 'Switch to keyboard entry'}));
    await userEvent.type(canvas.getByRole('textbox', {name: 'Date'}), '{Backspace}{Backspace}');
    await userEvent.click(canvas.getByRole('button', {name: 'Confirm booking'}));
    await expect(await canvas.findByText('Pick a date')).toBeInTheDocument();
    await expect(canvas.queryByText(/^Booked /)).toBeNull();
    await expect(canvas.queryByText('Closed that day')).toBeNull();
  },
};
