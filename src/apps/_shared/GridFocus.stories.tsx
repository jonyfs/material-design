import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {AppFrame, appArgs, appArgTypes, appParameters} from './AppStory';
import type {Device} from './core';
import {GridFocusApp} from './GridFocus';

const meta = {
  title: 'Apps/Foundation/GridFocus',
  tags: ['autodocs'],
  parameters: {...appParameters, docs: {...appParameters.docs, description: {component: 'Regression fixture: Grid items that open a detail keep their focus target and state while the section is hidden. Opening an item and pressing Escape or Back must return focus to that item.'}}},
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><GridFocusApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
/** Runs in the Interactions panel and under any Storybook test runner: opening an item and pressing Escape
 *  must return focus to that item without unmounting any Grid item. */
export const Default: Story = {
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const opener = await canvas.findByRole('button', {name: 'Open item 2'});
    await waitFor(() => expect(window.__gridFocus?.mounts).toBe(4));
    await userEvent.click(opener);
    await canvas.findByText(/Detail\. Press Escape/);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(document.activeElement).toBe(opener));
    await expect(window.__gridFocus?.unmounts).toBe(0);
    await expect(window.__gridFocus?.mounts).toBe(4);
  },
};
export const Phone: Story = {args: {device: 'phone'}};
export const Desktop: Story = {args: {device: 'desktop'}};
