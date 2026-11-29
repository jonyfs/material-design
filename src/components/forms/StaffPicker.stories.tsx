import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {StaffPicker} from './StaffPicker';

const staff = [
  {id: 'ana', name: 'Ana Souza', role: 'Stylist'},
  {id: 'bruno', name: 'Bruno Lima', role: 'Barber'},
  {id: 'carla', name: 'Carla Dias', role: 'Colorist', unavailable: 'On leave'},
  {id: 'diego', name: 'Diego Reis', role: 'Stylist'},
];

const meta = {
  title: 'Forms/StaffPicker',
  component: StaffPicker,
  tags: ['autodocs'],
  args: {staff, selected: null, anyLabel: 'Anyone'},
  render: (args) => {
    const [sel, setSel] = React.useState<string | null>(args.selected ?? null);
    React.useEffect(() => setSel(args.selected ?? null), [args.selected]);
    return <StaffPicker {...args} selected={sel} onSelect={setSel} />;
  },
} satisfies Meta<typeof StaffPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = {args: {selected: 'bruno'}};
export const WithLastStaff: Story = {args: {lastStaffId: 'ana'}};
export const CustomLabels: Story = {args: {anyLabel: 'First available', labels: {firstFree: 'First free', yourLast: 'Your last'}, lastStaffId: 'diego'}};
