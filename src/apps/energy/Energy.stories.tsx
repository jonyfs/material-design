import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {EnergyApp} from './App';

const meta = {
  title: 'Apps/Energy dashboard',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><EnergyApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** A partly typed billing date is no date: the panel asks for one instead of keeping the old day. */
export const PartialBillingDate: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: /./});
    await userEvent.click(within(bar).getByRole('button', {name: 'Costs'}));
    await userEvent.click(await canvas.findByRole('button', {name: 'Switch to keyboard entry'}));
    await userEvent.type(canvas.getByRole('textbox', {name: 'Date'}), '{Backspace}{Backspace}');
    await expect(await canvas.findByText('Pick a billing date')).toBeInTheDocument();
    await expect(canvas.queryByText(/from today$/)).toBeNull();
    await expect(canvas.queryByText(/NaN|Invalid Date/)).toBeNull();
  },
};
