import React from 'react';
import {expect, waitFor, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {ClinicLinkApp} from './App';
import {services} from './data';

const meta = {
  title: 'Apps/Telehealth',
  tags: ['autodocs'],
  parameters: appParameters,
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><ClinicLinkApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};
/** While the day is only partly typed there are no times to pick and Next is disabled; retyping the date brings them back. */
export const PartialDay: Story = {
  tags: ['!autodocs'],
  args: {device: 'phone'},
  play: async ({canvas, userEvent}) => {
    const bar = await canvas.findByRole('navigation', {name: 'Clinic Link'});
    await userEvent.click(within(bar).getByRole('button', {name: 'Book a Visit'}));
    await userEvent.click((await canvas.findAllByText(services[0]!.name))[0]!);
    await userEvent.click(canvas.getByRole('button', {name: 'Next'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Next'}));
    const slots = () => canvas.queryAllByRole('button', {name: /\d{1,2}:\d{2}/}).concat(canvas.queryAllByRole('radio', {name: /\d{1,2}:\d{2}/}));
    await waitFor(() => expect(slots().length).toBeGreaterThan(0));
    await userEvent.click(slots().find((s) => !s.hasAttribute('disabled') && s.getAttribute('aria-disabled') !== 'true')!);
    await expect(canvas.getByRole('button', {name: 'Next'})).toBeEnabled();
    await userEvent.click(canvas.getByRole('button', {name: 'Switch to keyboard entry'}));
    const field = canvas.getByRole<HTMLInputElement>('textbox', {name: 'Date'});
    const day = field.value;
    await userEvent.type(field, '{Backspace}{Backspace}');
    await expect(slots()).toHaveLength(0);
    await expect(canvas.getByRole('button', {name: 'Next'})).toBeDisabled();
    await userEvent.type(field, day.slice(-2));
    await waitFor(() => expect(slots().length).toBeGreaterThan(0));
  },
};
