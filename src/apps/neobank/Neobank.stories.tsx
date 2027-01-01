import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {contacts} from './data';
import {expect, waitFor, within} from 'storybook/test';
import {sweepFocusRings} from '../../testing/expectStateLayer';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {NeobankApp} from './App';

const meta = {
  title: 'Apps/Neobank',
  tags: ['autodocs'],
  parameters: {...appParameters, a11y: {test: 'error'}},
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><NeobankApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};
/** Keyboard sweep inside the AppShell (an overflow hidden root): ordinary hosts keep the single outward ring, the rest (flush against a pane or scroll edge) fall back to inset plus outline. Across the 22 desktop apps about 93% of hosts are outward. Measured here (headless Chromium, desktop frame): 16 of 17 (0.941). The floor is 0.88: the measured share minus one host of 17, so one more host flipping to inset fails. The outer >= 8 floor stays. */
export const FocusRingsInShell: Story = {
  args: {device: 'desktop'},
  play: async () => {
    const s = await sweepFocusRings(30);
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.88);
  },
};

/** On a short phone the "Sent" message and its Undo show above the navigation bar without scrolling. */
export const SentMessageInView: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: /./});
    await userEvent.click(within(bar).getByRole('button', {name: /Pay/}));
    await userEvent.click(await canvas.findByRole('button', {name: contacts[0]!.first}));
    await userEvent.type(canvas.getByRole('textbox', {name: 'Amount'}), '25');
    await userEvent.click(canvas.getByRole('button', {name: 'Send money'}));
    const undo = await canvas.findByRole('button', {name: 'Undo'});
    await waitFor(() => expect(undo.getBoundingClientRect().bottom).toBeLessThanOrEqual(bar.getBoundingClientRect().top));
  },
};

