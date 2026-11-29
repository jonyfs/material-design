import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Rating} from './Rating';

const meta = {
  title: 'Forms/Rating',
  component: Rating,
  tags: ['autodocs'],
  args: {value: 3, max: 5, size: 24, label: 'Rating'},
  argTypes: {value: {control: {type: 'range', min: 0, max: 10, step: 0.5}}, max: {control: 'number'}, size: {control: 'number'}, readOnly: {control: 'boolean'}},
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Interactive: Story = {
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? 0);
    React.useEffect(() => setV(args.value ?? 0), [args.value]);
    return <Rating {...args} value={v} onChange={setV} />;
  },
};
export const ReadOnly: Story = {args: {value: 4.5, readOnly: true}};
export const ReadOnlyWithCount: Story = {args: {value: 4.3, count: 128, readOnly: true}};
export const Large: Story = {args: {value: 4, size: 40, readOnly: true}};
export const TenStars: Story = {args: {value: 7, max: 10, readOnly: true}};
