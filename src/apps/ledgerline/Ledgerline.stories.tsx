import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {LedgerlineApp} from './App';
import {Login} from './screens/Login';
import {CtlContext, createCtl, sim, SEED} from './store';
import {expect, userEvent, waitFor, within} from 'storybook/test';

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
  args: {device: 'auto'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', live: true, workspace: 'Harbor & Pine Supply Co.', tourDone: true}} /></AppFrame>,
};

/** The operations wall-board: futurist components over the live numbers. */
export const ControlRoom: Story = {
  args: {device: 'desktop'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', live: true, tourDone: true, tabs: {home: 'room'}}} /></AppFrame>,
};

/* Every swatch dot of a colour picker paints a real colour (role names such as 'primary' are not CSS colours and
   drew transparent dots), and the stored choice shows as checked. */
async function expectPaintedSwatches(canvasElement: HTMLElement, group: string) {
  const c = within(canvasElement);
  const picker = await c.findByRole('radiogroup', {name: group}, {timeout: 5000});
  const radios = within(picker).getAllByRole('radio');
  await expect(radios.length).toBeGreaterThan(1);
  for (const r of radios) {
    const dot = r.querySelector('[data-md-touch-target]')?.nextElementSibling as HTMLElement;
    await expect(getComputedStyle(dot).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  }
  await expect(radios.filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(1);
}

/** Admin, Settings: the brand colour swatches paint the theme's colours and the saved one is checked. */
export const BrandColourSwatches: Story = {
  args: {device: 'desktop'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', workspace: 'Harbor & Pine Supply Co.', tourDone: true, tabs: {admin: 'settings'}}} /></AppFrame>,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Admin'))[0]!);
    await expectPaintedSwatches(canvasElement, 'Accent for printed documents');
    // Picking another swatch moves the check to it.
    const picker = c.getByRole('radiogroup', {name: 'Accent for printed documents'});
    await userEvent.click(within(picker).getByRole('radio', {name: 'Rose'}));
    await waitFor(() => expect(within(picker).getByRole('radio', {name: 'Rose'})).toHaveAttribute('aria-checked', 'true'));
  },
};

/** Operations, product detail: the shelf label swatches paint the theme's colours and the chosen one is checked. */
export const ShelfLabelSwatches: Story = {
  args: {device: 'desktop'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', workspace: 'Harbor & Pine Supply Co.', tourDone: true}} /></AppFrame>,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Operations'))[0]!);
    const sku = sim.createState(SEED).products[0]!.sku;
    await userEvent.click((await c.findAllByText(sku, {}, {timeout: 5000}))[0]!);
    await expectPaintedSwatches(canvasElement, 'Shelf label colour');
  },
};
