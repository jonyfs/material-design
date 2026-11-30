import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Chip, ChipSet} from './Chip';
import {View} from '../../rn';
import {expect, userEvent, within} from 'storybook/test';

const meta = {
  title: 'Collections/Chip',
  component: Chip,
  args: {label: 'Add reminder', variant: 'assist'},
  argTypes: {
    variant: {control: 'select', options: ['assist', 'filter', 'input', 'suggestion']},
    selected: {control: 'boolean'},
    disabled: {control: 'boolean'},
  },
} satisfies Meta<typeof Chip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Assist: Story = {args: {label: 'Add to calendar', icon: 'event'}};
export const Filter: Story = {args: {variant: 'filter', label: 'Open now', selected: true}};
export const Input: Story = {args: {variant: 'input', label: 'jane@example.com', onClose: () => {}}};
/** The remove button's name comes from `removeLabel` (a string, or a function of the label), not from a built-in English phrase. */
export const CustomRemoveLabel: Story = {
  args: {variant: 'input', label: 'jane@example.com', onClose: () => {}, removeLabel: (l: string) => `Drop ${l}`},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('button', {name: 'Drop jane@example.com'})).toBeInTheDocument();
    await expect(canvas.queryByRole('button', {name: /^Remove /})).toBeNull();
  },
};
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
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const a = canvas.getByRole('button', {name: 'Option A'});
    const b = canvas.getByRole('button', {name: 'Option B'});
    await step('selection is published to assistive technology', async () => {
      await expect(a).toHaveAttribute('aria-pressed', 'false');
      await expect(b).toHaveAttribute('aria-pressed', 'true');
    });
    await step('toggling updates the published state', async () => {
      await userEvent.click(a);
      await expect(a).toHaveAttribute('aria-pressed', 'true');
      await userEvent.click(b);
      await expect(b).toHaveAttribute('aria-pressed', 'false');
    });
  },
};
export const LongLabel: Story = {
  render: () => (
    <View style={{width: 180}}>
      <ChipSet>
        <Chip variant="input" label="a.very.long.address.for.a.recipient@example.com" onClose={() => {}} />
        <Chip variant="filter" label="Everything shipped within the last thirty days" selected />
      </ChipSet>
    </View>
  ),
};
