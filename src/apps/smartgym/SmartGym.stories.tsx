import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {SmartGymApp} from './App';

const meta = {
  title: 'Apps/SmartGym',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><SmartGymApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** Progress names each exercise, in the line and in its bar's accessible name, not by its id. */
export const ProgressNamesExercises: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: /./});
    await userEvent.click(within(bar).getByRole('button', {name: 'Progress'}));
    await expect(await canvas.findByRole('progressbar', {name: 'Bench press share of the top exercise'})).toBeInTheDocument();
    await expect(canvas.queryByText(/^bench:/)).toBeNull();
  },
};
