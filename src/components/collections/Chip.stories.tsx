import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Chip, ChipSet} from './Chip';

const meta = {
  title: 'Collections/Chip',
  component: Chip,
  tags: ['autodocs'],
  args: {label: 'Chip', variant: 'assist'},
  argTypes: {
    variant: {control: 'select', options: ['assist', 'filter', 'input', 'suggestion']},
    selected: {control: 'boolean'},
    disabled: {control: 'boolean'},
  },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Assist: Story = {args: {label: 'Add to calendar', icon: 'event'}};
export const Filter: Story = {args: {variant: 'filter', label: 'Open now', selected: true}};
export const Input: Story = {args: {variant: 'input', label: 'jane@example.com', onClose: () => {}}};
export const Suggestion: Story = {args: {variant: 'suggestion', label: 'Nearby'}};
export const Disabled: Story = {args: {disabled: true}};
export const FilterSet: Story = {
  render: () => {
    const [sel, setSel] = React.useState<string[]>(['b']);
    const toggle = (k: string) => setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
    return (
      <ChipSet>
        {['a', 'b', 'c'].map((k) => (
          <Chip key={k} variant="filter" label={'Option ' + k.toUpperCase()} selected={sel.includes(k)} onPress={() => toggle(k)} />
        ))}
      </ChipSet>
    );
  },
};
