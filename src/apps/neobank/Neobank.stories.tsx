import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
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
