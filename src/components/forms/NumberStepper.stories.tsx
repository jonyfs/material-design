import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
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
export const WithSuffix: Story = {args: {label: 'Guests', suffix: 'pax', value: 4}};
export const AtMinimum: Story = {args: {value: 0}};
export const AtMaximum: Story = {args: {value: 10}};
export const LargeStep: Story = {args: {step: 5, max: 100, value: 25}};
export const Disabled: Story = {args: {disabled: true}};
