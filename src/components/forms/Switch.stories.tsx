import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {Switch} from './Switch';

const meta = {
  title: 'Forms/Switch',
  component: Switch,
  tags: ['autodocs'],
  args: {value: false, disabled: false, icons: false, accessibilityLabel: 'Notifications'},
  argTypes: {value: {control: 'boolean'}, disabled: {control: 'boolean'}, icons: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(!!args.value);
    React.useEffect(() => setV(!!args.value), [args.value]);
    return <Switch {...args} value={v} onValueChange={setV} />;
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const On: Story = {args: {value: true}};
export const WithIcons: Story = {args: {icons: true, value: true}};
export const DisabledOff: Story = {args: {disabled: true}};
export const DisabledOn: Story = {args: {disabled: true, value: true}};

/** The accessible role, name and checked state are exposed to the DOM, not only to native. */
export const Labelled: Story = {args: {accessibilityLabel: 'Email notifications', value: true}};

/** Spike: keyboard Space and pointer click both flip the switch. */
export const ToggleInteraction: Story = {
  args: {accessibilityLabel: 'Notifications', value: false},
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const sw = await canvas.findByRole('switch', {name: 'Notifications'});
    await step('starts off', async () => {
      await expect(sw).toHaveAttribute('aria-checked', 'false');
    });
    await step('pointer click turns it on', async () => {
      await userEvent.click(sw);
      await expect(sw).toHaveAttribute('aria-checked', 'true');
    });
    await step('Space turns it off', async () => {
      sw.focus();
      await userEvent.keyboard(' ');
      await expect(sw).toHaveAttribute('aria-checked', 'false');
    });
    await step('Tab reaches it', async () => {
      sw.blur();
      await userEvent.tab();
      await expect(sw).toHaveFocus();
    });
  },
};
