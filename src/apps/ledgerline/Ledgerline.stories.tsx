import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {LedgerlineApp} from './App';
import {Login} from './screens/Login';
import {CtlContext, createCtl} from './store';

const meta = {
  title: 'Apps/Ledgerline ERP',
  tags: ['autodocs'],
  parameters: {...appParameters, docs: {...appParameters.docs, description: {component: 'A complete fictional ERP for a wholesale distributor (Harbor & Pine Supply Co.): sign in, workspace picker, then Home, Finance, Operations, People and Admin with a live, seeded simulation. Demo access is shown on the sign-in screen. Demo data, not real accounting or financial advice.'}}},
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** The sign-in flow on its own: password rules, lockout after three tries, two-step code, password reset and workspace picker. */
export const SignIn: Story = {
  args: {device: 'phone'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><CtlContext.Provider value={createCtl()}><Login /></CtlContext.Provider></AppFrame>,
};

/** The app with the sign-in skipped and Live on, for quick reviews. */
export const Live: Story = {
  args: {device: 'desktop'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', live: true, workspace: 'Harbor & Pine Supply Co.', tourDone: true}} /></AppFrame>,
};

/** The operations wall-board: futurist components over the live numbers. */
export const ControlRoom: Story = {
  args: {device: 'desktop'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', live: true, tourDone: true, tabs: {home: 'room'}}} /></AppFrame>,
};
