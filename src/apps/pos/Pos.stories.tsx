import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {PosApp} from './App';

const meta = {
  title: 'Apps/Restaurant POS',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><PosApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** Menu on a phone has two navigation landmarks, the shell's bar and the category bar, so the category bar is named. */
export const MenuCategories: Story = {
  args: {device: 'phone'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Menu'))[0]!);
    await expect(await c.findByRole('navigation', {name: 'Menu categories'}, {timeout: 5000})).toBeVisible();
  },
};
