import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Select} from './Select';
import {expect, userEvent, waitFor, within} from 'storybook/test';

const options = [
  {label: 'Haircut', value: 'haircut'},
  {label: 'Coloring', value: 'coloring'},
  {label: 'Manicure', value: 'manicure'},
];

const meta = {
  title: 'Forms/Select',
  component: Select,
  args: {label: 'Service', options, disabled: false, error: false, placeholder: 'Select'},
  argTypes: {disabled: {control: 'boolean'}, error: {control: 'boolean'}},
  parameters: {a11y: {test: 'error'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <Select {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The empty-state text is a prop, so an app passes its own translation instead of the built-in `Select`. */
export const CustomPlaceholder: Story = {args: {placeholder: 'Choose a service'}};
/**
 * Keyboard and screen-reader notes: the trigger is named "Service, Coloring" (label, then value) and
 * reports whether the menu is expanded. Enter, Space or the arrow keys open the menu with focus on the
 * chosen option; Up and Down move, Home and End jump, a letter jumps to the next label starting with it,
 * Enter or Space picks, and Escape, Tab or a tap outside close it and return focus to the trigger.
 */
export const WithValue: Story = {
  args: {value: 'coloring'},
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', {name: 'Service, Coloring'});
    await step('the trigger name carries the chosen value', async () => {
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
    await step('the open menu marks the chosen option with state and a check, and items are 48dp', async () => {
      await userEvent.click(trigger);
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      const chosen = canvas.getByRole('option', {name: /Coloring/});
      await expect(chosen).toHaveAttribute('aria-selected', 'true');
      await expect(chosen).toHaveTextContent('check');
      await expect(canvas.getByRole('option', {name: 'Haircut'})).toHaveAttribute('aria-selected', 'false');
      for (const o of canvas.getAllByRole('option')) await expect(o.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
      await waitFor(() => expect(chosen).toHaveFocus());
    });
    await step('arrows, Home, End and typeahead move focus', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await expect(canvas.getByRole('option', {name: 'Manicure'})).toHaveFocus();
      await userEvent.keyboard('{Home}');
      await expect(canvas.getByRole('option', {name: 'Haircut'})).toHaveFocus();
      await userEvent.keyboard('{End}');
      await expect(canvas.getByRole('option', {name: 'Manicure'})).toHaveFocus();
      await userEvent.keyboard('c');
      await expect(canvas.getByRole('option', {name: /Coloring/})).toHaveFocus();
    });
    await step('Escape closes the menu and returns focus to the trigger', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByRole('listbox')).toBeNull());
      await expect(trigger).toHaveFocus();
    });
    await step('a tap outside closes the menu', async () => {
      await userEvent.click(trigger);
      await expect(canvas.getByRole('listbox')).toBeInTheDocument();
      await userEvent.click(canvasElement.ownerDocument.body);
      await waitFor(() => expect(canvas.queryByRole('listbox')).toBeNull());
    });
    await step('Enter picks the focused option and the name follows', async () => {
      await userEvent.click(trigger);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await expect(canvas.getByRole('button', {name: 'Service, Manicure'})).toBeInTheDocument();
      await expect(canvas.queryByRole('listbox')).toBeNull();
    });
  },
};
/** Nothing chosen: the placeholder takes the value slot of the name. */
export const EmptyName: Story = {
  play: async ({canvas}) => {
    await expect(canvas.getByRole('button', {name: 'Service, Select'})).toBeInTheDocument();
  },
};
export const WithHelperText: Story = {args: {supporting: 'Choose the service to book'}};
export const Error: Story = {args: {error: true, errorText: 'A service is required'}};
export const Disabled: Story = {args: {disabled: true, value: 'haircut'}};

export const LongOptionNarrow: Story = {
  args: {label: 'Service', value: 'long', options: [{label: 'Full colour treatment with toner, deep conditioning and blow dry', value: 'long'}, ...options]},
  decorators: [(Story) => <View style={{width: 240}}><Story /></View>],
};
