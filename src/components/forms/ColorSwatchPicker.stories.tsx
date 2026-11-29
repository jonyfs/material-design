import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ColorSwatchPicker} from './ColorSwatchPicker';

const swatches = [
  {value: '#B3261E', name: 'Red'}, {value: '#E8710A', name: 'Orange'}, {value: '#F9AB00', name: 'Yellow'},
  {value: '#188038', name: 'Green'}, {value: '#1A73E8', name: 'Blue'}, {value: '#9334E6', name: 'Purple'},
];

const meta = {
  title: 'Forms/ColorSwatchPicker',
  component: ColorSwatchPicker,
  tags: ['autodocs'],
  args: {swatches, label: 'Colour', size: 36, value: '#1A73E8'},
  argTypes: {size: {control: {type: 'range', min: 24, max: 64, step: 4}}},
  render: (args) => {
    const [v, setV] = React.useState(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <ColorSwatchPicker {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof ColorSwatchPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoSelection: Story = {args: {value: undefined}};
export const Large: Story = {args: {size: 52}};
export const CustomLabel: Story = {args: {label: 'Calendar colour'}};
