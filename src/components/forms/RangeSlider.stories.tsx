import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {RangeSlider} from './RangeSlider';

const meta = {
  title: 'Forms/RangeSlider',
  component: RangeSlider,
  tags: ['autodocs'],
  args: {value: [20, 80], min: 0, max: 100, step: 1, minGap: 0},
  // min, max, step and minGap are read once by the component's drag handler (PanResponder built on mount),
  // so a live control would desync drag from the arrow keys. Each story sets them through args instead.
  argTypes: {min: {control: false}, max: {control: false}, step: {control: false}, minGap: {control: false}},
  render: (args) => {
    const [v, setV] = React.useState<[number, number]>(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <RangeSlider {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof RangeSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stepped: Story = {args: {step: 10, value: [30, 70]}};
export const MinimumGap: Story = {args: {minGap: 20, value: [40, 60]}};
export const PriceRange: Story = {
  args: {min: 0, max: 500, step: 5, value: [100, 300], format: (n: number) => '$' + n, labels: ['Min price', 'Max price']},
};
