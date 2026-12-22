import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Animated} from '../../rn';
import {holdExit} from '../../testing/holdExit';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {SmartHomeApp} from './App';

const meta = {
  title: 'Apps/Smart home',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><SmartHomeApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** Deleting an automation goes back at once. Its form keeps what it showed while it leaves, and does not turn into a new, empty one. */
export const DeletedAutomationLeaves: Story = {
  args: {device: 'phone'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: 'Automations'}));
    await userEvent.click(await c.findByRole('button', {name: 'Edit Wake up'}));
    const remove = await c.findByRole('button', {name: 'Delete'});
    const hold = holdExit(Animated);
    try {
      await userEvent.click(remove);
      await waitFor(() => expect(c.queryByRole('button', {name: 'Edit Wake up'})).toBeNull());
      await expect(remove.isConnected).toBe(true);
      hold.release();
      await waitFor(() => expect(remove.isConnected).toBe(false));
    } finally {
      hold.restore();
    }
  },
};
