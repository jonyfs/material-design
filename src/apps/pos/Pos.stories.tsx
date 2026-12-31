import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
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

/** A voided order whose table has a new party cannot be reopened: the toast says why and offers no Undo. */
export const VoidAfterTableRetaken: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: /./});
    const tab = (name: RegExp) => userEvent.click(within(bar).getByRole('button', {name}));
    const table = 'Table 1';
    await userEvent.click(await canvas.findByRole('button', {name: /Table 1\b/}));
    await userEvent.click(await canvas.findByRole('button', {name: 'Seat party and open order'}));
    await userEvent.click(await canvas.findByRole('button', {name: 'Void order'}));
    await userEvent.click(within(await within(document.body).findByRole('dialog')).getByRole('button', {name: 'Void order'}));
    await expect(await canvas.findByRole('button', {name: 'Undo'})).toBeInTheDocument();
    /* Voided in place: the area that now holds no field still takes a tab stop while it overflows. */
    const scroller = () => {
      let el: HTMLElement | null = canvas.getByText('This order was voided');
      while (el && !/auto|scroll/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
      return el!;
    };
    await waitFor(() => expect(scroller().scrollHeight).toBeGreaterThan(scroller().clientHeight));
    await waitFor(() => expect(scroller()).toHaveAttribute('tabindex', '0'));
    await userEvent.click(canvas.getByRole('button', {name: 'Back'}));
    await tab(/Floor/);
    await userEvent.click((await canvas.findAllByText(table))[0]!);
    await userEvent.click(await canvas.findByRole('button', {name: 'Seat party and open order'}));
    await userEvent.click(await canvas.findByRole('button', {name: 'Back'}));
    await tab(/Orders/);
    await userEvent.click(await canvas.findByRole('tab', {name: /^Closed/}));
    await userEvent.click((await canvas.findAllByText(new RegExp(`^${table} · `)))[0]!);
    await expect(await canvas.findByText(/has a new party, so it cannot be reopened/)).toBeInTheDocument();
    await expect(canvas.queryByRole('button', {name: 'Undo'})).toBeNull();
  },
};

/** An order line's only action is Remove: a held Enter on "More" must not run it. */
export const HeldEnterRemovesNoOrderLine: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    await userEvent.click(await canvas.findByRole('button', {name: /Table 2\b/}));
    await userEvent.click(await canvas.findByRole('button', {name: 'Open order'}));
    const more = (await canvas.findAllByRole('button', {name: 'More actions'}))[0]!;
    const rows = canvas.getAllByRole('button', {name: 'More actions'}).length;
    more.focus();
    await userEvent.keyboard('{Enter>16/}');
    await expect(canvas.getAllByRole('button', {name: 'More actions'})).toHaveLength(rows);
    await waitFor(() => expect(document.activeElement).toHaveAttribute('aria-label', expect.stringMatching(/^Remove /)));
  },
};
