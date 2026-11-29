import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ServiceSelect} from './ServiceSelect';

const services = [
  {id: 'cut', name: 'Haircut', minutes: 45, price: 60, description: 'Wash, cut and finish'},
  {id: 'color', name: 'Coloring', minutes: 120, price: 180, priceFrom: true, description: 'Price depends on hair length'},
  {id: 'nails', name: 'Manicure', minutes: 30, price: 40},
];

const meta = {
  title: 'Forms/ServiceSelect',
  component: ServiceSelect,
  tags: ['autodocs'],
  args: {services, selected: ['cut'], multiple: true, currency: 'USD', locale: 'en-US', showTotal: true},
  argTypes: {multiple: {control: 'boolean'}, showTotal: {control: 'boolean'}, currency: {control: 'select', options: ['USD', 'EUR', 'BRL']}},
  render: (args) => {
    const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
    React.useEffect(() => setSel(args.selected ?? []), [args.selected]);
    return <ServiceSelect {...args} selected={sel} onChange={setSel} />;
  },
} satisfies Meta<typeof ServiceSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SingleChoice: Story = {args: {multiple: false}};
export const NoTotal: Story = {args: {showTotal: false}};
export const BrazilianReal: Story = {args: {currency: 'BRL', locale: 'pt-BR', selected: ['cut', 'color']}};
export const NothingSelected: Story = {args: {selected: []}};
