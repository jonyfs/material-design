import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {EchoCastApp} from './App';

const meta = {
  title: 'Apps/Podcast player',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><EchoCastApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** A download can be removed without a swipe: the row's "More" button reveals the action to the keyboard. */
export const RemoveDownloadByKeyboard: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: 'Echo Cast'});
    await userEvent.click(within(bar).getByRole('button', {name: /Downloads/}));
    const more = await canvas.findByRole('button', {name: /^More actions for /});
    const title = more.getAttribute('aria-label')!.replace('More actions for ', '');
    more.focus();
    await userEvent.keyboard('{Enter}');
    const remove = canvas.getByRole('button', {name: `Remove ${title}`});
    await waitFor(() => expect(remove).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await expect(await canvas.findByText('No downloads yet')).toBeInTheDocument();
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Browse new episodes'})).toHaveFocus());
  },
};

/** Holding Enter removes nothing from "More", and one episode from "Remove". */
export const HeldEnterRemovesOneDownload: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: 'Echo Cast'});
    await userEvent.click(within(bar).getByRole('button', {name: /Downloads/}));
    const more = (await canvas.findAllByRole('button', {name: /^More actions for /}))[0]!;
    const rows = canvas.getAllByRole('button', {name: /^More actions for /}).length;
    const title = more.getAttribute('aria-label')!.replace('More actions for ', '');
    more.focus();
    await userEvent.keyboard('{Enter>16/}');
    await expect(canvas.queryAllByRole('button', {name: /^More actions for /})).toHaveLength(rows);
    await waitFor(() => expect(canvas.getByRole('button', {name: `Remove ${title}`})).toHaveFocus());
    await userEvent.keyboard('{Enter>16/}');
    await expect(canvas.queryAllByRole('button', {name: /^More actions for /})).toHaveLength(rows - 1);
    /* On down to the last one: the held key does not press the empty screen's button either. */
    for (let left = rows - 1; left > 0; left--) {
      canvas.getAllByRole('button', {name: /^More actions for /})[0]!.focus();
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(document.activeElement).toHaveAttribute('aria-label', expect.stringMatching(/^Remove /)));
      await userEvent.keyboard('{Enter>16/}');
    }
    await expect(canvas.getByText('No downloads yet')).toBeInTheDocument();
    await expect(canvas.getByRole('button', {name: 'Browse new episodes'})).toHaveFocus();
  },
};

/** The queue rows reveal Play and Remove the same way. */
export const QueueActionsByKeyboard: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: 'Echo Cast'});
    await userEvent.click(within(bar).getByRole('button', {name: /Library/}));
    await userEvent.click(await canvas.findByRole('tab', {name: /Queue/}));
    const more = (await canvas.findAllByRole('button', {name: /^More actions for /}))[0]!;
    const title = more.getAttribute('aria-label')!.replace('More actions for ', '');
    more.focus();
    await userEvent.keyboard('{Enter}');
    /* Play is first, Remove follows it in Tab order. */
    await waitFor(() => expect(canvas.getByRole('button', {name: `Play ${title}`})).toHaveFocus());
    await userEvent.tab();
    await expect(canvas.getByRole('button', {name: `Remove ${title}`})).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.queryByRole('button', {name: `More actions for ${title}`})).toBeNull());
    await waitFor(() => expect(canvas.getAllByRole('button', {name: /^More actions for /})[0]).toHaveFocus());
  },
};
