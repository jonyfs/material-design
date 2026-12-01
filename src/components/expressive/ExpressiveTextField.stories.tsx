import React from 'react';
import {expect, userEvent, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ExpressiveTextField} from './ExpressiveTextField';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/ExpressiveTextField',
  tags: ['autodocs'],
  component: ExpressiveTextField,
  args: {label: 'Email', placeholder: 'name@example.com', supporting: 'We never share your address', shape: 'rounded', tone: 'tonal', labelPosition: 'inside'},
  argTypes: {
    shape: {control: 'select', options: ['rounded', 'boxy']},
    tone: {control: 'select', options: ['tonal', 'plain']},
    labelPosition: {control: 'select', options: ['above', 'inside', 'cutout']},
    error: {control: 'boolean'},
    disabled: {control: 'boolean'},
    required: {control: 'boolean'},
    onChangeText: {action: 'changeText'},
  },
  render: (args) => {
    const [value, setValue] = React.useState(args.value ?? '');
    // Resync when the value control (or a story's args) changes, otherwise the control does nothing.
    React.useEffect(() => setValue(args.value ?? ''), [args.value]);
    return <ExpressiveTextField {...args} value={value} onChangeText={(t) => { setValue(t); args.onChangeText?.(t); }} />;
  },
} satisfies Meta<typeof ExpressiveTextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The browser's own focus outline must not draw a second box inside the field. */
export const NoBrowserFocusBox: Story = {
  play: async ({canvasElement, step}) => {
    const input = within(canvasElement).getAllByRole('textbox')[0] as HTMLInputElement;
    await step('focus and type', async () => {
      await userEvent.click(input);
      await userEvent.type(input, 'Hello');
      await expect(input).toHaveFocus();
    });
    await step('no browser outline on the input', async () => {
      await expect(getComputedStyle(input).outlineStyle).toBe('none');
    });
  },
};
export const LabelAbove: Story = {args: {labelPosition: 'above'}};
export const LabelCutout: Story = {args: {labelPosition: 'cutout', tone: 'plain'}};
export const Boxy: Story = {args: {shape: 'boxy'}};
export const Plain: Story = {args: {tone: 'plain'}};
export const WithIcons: Story = {args: {leading: <Icon name="mail" />, trailing: <Icon name="check_circle" />}};
export const Filled: Story = {args: {value: 'jane@example.com'}};
export const ErrorState: Story = {args: {error: true, errorText: 'Enter a valid email address', value: 'jane@'}};
export const Disabled: Story = {args: {disabled: true, value: 'locked@example.com'}};
export const Required: Story = {args: {required: true}};

/** Web: the live region is in the DOM, empty, before any error text arrives, so the text is announced when it is added. */
export const LiveRegionMounted: Story = {
  args: {error: false, supporting: ''},
  play: async ({canvasElement}) => {
    const region = canvasElement.querySelector('[aria-live="polite"]');
    await expect(region).not.toBeNull();
    await expect(region?.textContent ?? '').toBe('');
  },
};
