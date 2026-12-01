import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, within} from 'storybook/test';
import {SignaturePad} from './SignaturePad';

const meta = {
  title: 'Forms/SignaturePad',
  tags: ['autodocs'],
  component: SignaturePad,
  args: {label: 'Signature', height: 180, strokeWidth: 2.5, allowTyped: true, onChange: fn(), onTypeInstead: fn(), onTypedChange: fn()},
  argTypes: {height: {control: {type: 'range', min: 100, max: 320, step: 10}}, strokeWidth: {control: {type: 'range', min: 1, max: 8, step: 0.5}}, allowTyped: {control: 'boolean'}},
} satisfies Meta<typeof SignaturePad>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Tall: Story = {args: {height: 280}};
export const ThickStroke: Story = {args: {strokeWidth: 6}};
export const WithoutTypedOption: Story = {args: {allowTyped: false}};
export const CustomLabel: Story = {args: {label: 'Sign here to accept the contract'}};

/** The keyboard alternative: "Type instead" swaps the canvas for a name field and reports the typed name. */
export const TypedAlternative: Story = {
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    await userEvent.click(c.getByRole('button', {name: 'Type instead'}));
    await expect(args.onTypeInstead).toHaveBeenCalled();
    await userEvent.type(c.getByRole('textbox', {name: 'Type your full name'}), 'Ada Lovelace');
    await expect(args.onTypedChange).toHaveBeenLastCalledWith('Ada Lovelace');
    await userEvent.click(c.getByRole('button', {name: 'Draw instead'}));
    await expect(c.getByRole('img')).toBeVisible();
  },
};
