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

/** On the flat rate nothing warns about an evening price that plan does not charge. */
export const FlatPlanHasNoPeakWarning: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: /./});
    const tab = (name: RegExp) => userEvent.click(within(bar).getByRole('button', {name}));
    /* Raise the load threshold to its top, so the Overview shows the evening banner and not the load warning. */
    await tab(/Alerts/);
    (await canvas.findByRole('slider')).focus();
    await userEvent.keyboard('{End}');
    await expect(canvas.getByText('Evening peak is expensive')).toBeInTheDocument();
    await tab(/Overview/);
    await expect(await canvas.findByText('Evening peak starts at 17:00')).toBeInTheDocument();
    await tab(/Costs/);
    await userEvent.click(await canvas.findByRole('button', {name: /Tariff plan/}));
    await userEvent.click(await within(document.body).findByRole('option', {name: /Flat rate/}));
    await tab(/Overview/);
    await expect(canvas.queryByText('Evening peak starts at 17:00')).toBeNull();
    await tab(/Alerts/);
    await expect(canvas.queryByText('Evening peak is expensive')).toBeNull();
  },
};
