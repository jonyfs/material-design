import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Slider} from './Slider';

const meta = {
  title: 'Forms/Slider',
  component: Slider,
  tags: ['autodocs'],
  args: {value: 40, min: 0, max: 100, step: 1, disabled: false, accessibilityLabel: 'Volume'},
  argTypes: {min: {control: 'number'}, max: {control: 'number'}, step: {control: 'number'}, disabled: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? 0);
    React.useEffect(() => setV(args.value ?? 0), [args.value]);
    return <Slider {...args} value={v} onValueChange={setV} />;
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stepped: Story = {args: {step: 10, value: 50}};
export const CustomRange: Story = {args: {min: -10, max: 10, value: 0}};
export const Disabled: Story = {args: {disabled: true}};
/** `valueText` is what a screen reader says instead of the bare number. */
export const WithSpokenValue: Story = {args: {value: 50, accessibilityLabel: 'Volume', valueText: 'Half volume'}};
