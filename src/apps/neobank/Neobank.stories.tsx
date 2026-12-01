import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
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
/** Keyboard sweep inside the AppShell (an overflow hidden root): ordinary hosts keep the single outward ring, the rest (flush against a pane or scroll edge) fall back to inset plus outline. Across the 22 desktop apps about 93% of hosts are outward; 0.6 leaves room for viewport-dependent edge rows. */
export const FocusRingsInShell: Story = {
  args: {device: 'desktop'},
  play: async () => {
    const s = await sweepFocusRings(30);
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.6);
  },
};
