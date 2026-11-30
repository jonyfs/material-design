import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {PasswordField} from './PasswordField';

const meta = {
  title: 'Forms/PasswordField',
  component: PasswordField,
  tags: ['autodocs'],
  parameters: {a11y: {test: 'error'}},
  args: {label: 'Password', mode: 'current', variant: 'outlined', disabled: false, error: false, required: false},
  argTypes: {
    mode: {control: 'select', options: ['current', 'new']},
    variant: {control: 'select', options: ['filled', 'outlined']},
    disabled: {control: 'boolean'},
    error: {control: 'boolean'},
    required: {control: 'boolean'},
    rules: {control: false},
  },
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? '');
    React.useEffect(() => setV(args.value ?? ''), [args.value]);
    return <PasswordField {...args} value={v} onChangeText={setV} />;
  },
} satisfies Meta<typeof PasswordField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const NewPassword: Story = {args: {mode: 'new', label: 'New password', value: 'Abc12345'}};
export const CustomRules: Story = {
  args: {mode: 'new', label: 'New password', rules: [{label: 'At least 12 characters', test: (v: string) => v.length >= 12}, {label: 'Contains a digit', test: (v: string) => /\d/.test(v)}]},
};
export const WithHelperText: Story = {args: {supporting: 'Use the password from your last login'}};
export const Error: Story = {args: {error: true, errorText: 'Incorrect email or password', value: 'wrong'}};
export const Disabled: Story = {args: {disabled: true}};

/** Spike: the reveal toggle works by pointer and by Enter, and flips the input type. */
export const RevealToggleInteraction: Story = {
  args: {value: 'hunter2'},
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const input = canvasElement.querySelector('input') as HTMLInputElement;
    const toggle = await canvas.findByRole('button', {name: 'Show password'});
    await step('hidden by default', async () => {
      await expect(input.type).toBe('password');
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });
    await step('click reveals', async () => {
      await userEvent.click(toggle);
      await expect(input.type).toBe('text');
      await expect(await canvas.findByRole('button', {name: 'Hide password'})).toHaveAttribute('aria-expanded', 'true');
    });
    await step('Enter hides again', async () => {
      const hide = await canvas.findByRole('button', {name: 'Hide password'});
      hide.focus();
      await userEvent.keyboard('{Enter}');
      await expect(input.type).toBe('password');
    });
  },
};
