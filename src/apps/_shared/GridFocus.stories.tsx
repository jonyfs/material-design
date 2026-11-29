import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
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
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Desktop: Story = {args: {device: 'desktop'}};
