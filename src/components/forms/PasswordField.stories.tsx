import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {PasswordField} from './PasswordField';
import {View} from '../../rn';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';

const meta = {
  title: 'Forms/PasswordField',
  tags: ['autodocs'],
  component: PasswordField,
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
    /* An app lets go of an error once the text is edited, and so do the stories. */
    const [edited, setEdited] = React.useState(false);
    React.useEffect(() => setEdited(false), [args.error, args.value]);
    return <PasswordField {...args} error={args.error && !edited} value={v} onChangeText={(t) => { setV(t); setEdited(true); }} />;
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

/** The reveal toggle works by pointer and by Enter, and flips the input type. */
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

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The show/hide button reaches 48dp tall at normal text size and 96dp at 200%; the sideways reach is capped (32dp, 48dp) so it never enters the field's own text, measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget(await within(canvasElement).findByRole('button', {name: /show password/i}), {height: 48, width: 32});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget(await within(canvasElement).findByRole('button', {name: /show password/i}), {height: 96, width: 48});
  },
};

/** Web: the show/hide button shows hover, keyboard focus with the ring, and pressed (light and dark). */
export const ToggleStateLayers: Story = {
  args: {value: 'hunter2'},
  play: async ({canvas}) => {
    await expectStateLayers(await canvas.findByRole('button', {name: /(show|hide) password/i}), {radius: 12});
  },
};
export const ToggleStateLayersDark: Story = {...ToggleStateLayers, globals: {mode: 'dark'}};

/** A field that is disabled while the pointer rests on the show/hide button (a form that locks on submit) drops the layer. */
export const DisabledWhileHovered: Story = {
  tags: ['!autodocs'],
  args: {value: 'hunter2'},
  argTypes: {disabled: {control: false}},
  render: (args) => {
    const [disabled, setDisabled] = React.useState(false);
    return (
      <View style={{gap: 16}}>
        <PasswordField {...args} disabled={disabled} />
        <button type="button" onClick={() => setDisabled(true)}>Lock</button>
      </View>
    );
  },
  play: async ({canvas, userEvent: user}) => {
    const toggle = await canvas.findByRole('button', {name: 'Show password'});
    await user.hover(toggle);
    await waitFor(() => expect(findStateLayers(toggle)).toHaveLength(1));
    /* A click from script: the pointer stays on the toggle. */
    canvas.getByRole('button', {name: 'Lock'}).click();
    await waitFor(() => expect(toggle).toHaveAttribute('aria-disabled', 'true'));
    await expect(findStateLayers(toggle)).toHaveLength(0);
  },
};

/** The Error story lets go of the error once the password is edited. */
export const ErrorClearsOnInput: Story = {
  ...Error,
  tags: ['!autodocs'],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(c.getByText('Incorrect email or password')).toBeInTheDocument();
    await userEvent.type(canvasElement.querySelector('input')!, 'x');
    await waitFor(() => expect(c.queryByText('Incorrect email or password')).toBeNull());
  },
};
