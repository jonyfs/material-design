import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {sweepFocusRings} from '../../testing/expectStateLayer';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {CrmApp} from './App';

const meta = {
  title: 'Apps/CRM',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><CrmApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};
/** Keyboard sweep inside the AppShell (an overflow hidden root): ordinary hosts keep the single outward ring, the rest (flush against a pane or scroll edge) fall back to inset plus outline. Across the 22 desktop apps about 93% of hosts are outward. Measured here (headless Chromium, desktop frame): 11 of 16 (0.6875). The floor is 0.62: the measured share minus one host of 16, so one more host flipping to inset fails. The outer >= 8 floor stays. */
export const FocusRingsInShell: Story = {
  args: {device: 'desktop'},
  play: async () => {
    const s = await sweepFocusRings(30);
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.62);
  },
};

/** A task row's only action is Delete: a held Enter on "More" must not run it. */
export const HeldEnterDeletesNoTask: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    await userEvent.click((await canvas.findAllByText('Tasks'))[0]!);
    const more = (await canvas.findAllByRole('button', {name: 'More actions'}))[0]!;
    const rows = canvas.getAllByRole('button', {name: 'More actions'}).length;
    more.focus();
    await userEvent.keyboard('{Enter>16/}');
    await expect(canvas.getAllByRole('button', {name: 'More actions'})).toHaveLength(rows);
    await waitFor(() => expect(document.activeElement).toHaveAttribute('aria-label', expect.stringMatching(/^Delete /)));
    await userEvent.keyboard('{Enter>16/}');
    await expect(canvas.getAllByRole('button', {name: 'More actions'})).toHaveLength(rows - 1);
  },
};
