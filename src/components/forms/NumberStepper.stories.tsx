import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {NumberStepper} from './NumberStepper';

const meta = {
  title: 'Forms/NumberStepper',
  tags: ['autodocs'],
  component: NumberStepper,
  // The a11y gate is an error here: this family was clean in the axe sweep and a regression should fail CI, not warn.
  parameters: {a11y: {test: 'error'}},
  args: {value: 2, min: 0, max: 10, step: 1, label: 'Quantity', disabled: false},
  argTypes: {min: {control: 'number'}, max: {control: 'number'}, step: {control: 'number'}, disabled: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? 0);
    React.useEffect(() => setV(args.value ?? 0), [args.value]);
    return <NumberStepper {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof NumberStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The unit is part of the spoken value, not only a text beside the field. */
export const WithSuffix: Story = {
  args: {label: 'Guests', suffix: 'pax', value: 4},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const field = c.getByRole('spinbutton', {name: 'Guests'});
    const spoken = () => ['min', 'max', 'now', 'text'].map((k) => field.getAttribute('aria-value' + k));
    await expect(spoken()).toEqual(['0', '10', '4', '4 pax']);
    await userEvent.click(c.getByRole('button', {name: 'Increase Guests'}));
    await expect(spoken()).toEqual(['0', '10', '5', '5 pax']);
  },
};
export const AtMinimum: Story = {args: {value: 0}};
export const AtMaximum: Story = {args: {value: 10}};
export const LargeStep: Story = {args: {step: 5, max: 100, value: 25}};
export const Disabled: Story = {args: {disabled: true}};
