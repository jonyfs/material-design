import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn} from 'storybook/test';
import {View} from '../../rn';
import {LeaderRow} from './LeaderRow';

const meta = {
  title: 'Collections/LeaderRow',
  tags: ['autodocs'],
  component: LeaderRow,
  args: {label: 'Cut and finish', value: '$32'},
  argTypes: {
    label: {control: 'text'},
    value: {control: 'text'},
    accessibilityLabel: {control: 'text'},
    radius: {control: {type: 'number', min: 0, max: 28, step: 2}},
    onPress: {control: false},
  },
  decorators: [(Story) => <View style={{width: 320}}><Story /></View>],
} satisfies Meta<typeof LeaderRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Without onPress: one item for assistive tech, and no tab stop. */
export const Default: Story = {
  /* `radius` shapes the state layer and focus ring, which only a pressable row has. */
  parameters: {controls: {exclude: ['radius']}},
  play: async ({canvas, canvasElement}) => {
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvasElement.querySelector('[tabindex]')).toBeNull();
    await expect(canvas.getByText('Cut and finish, $32')).toBeInTheDocument();
    await expect(canvas.getByText('$32').closest('[aria-hidden="true"]')).not.toBeNull();
    await expect(canvas.getByText('Cut and finish').closest('[aria-hidden="true"]')).not.toBeNull();
    await expect(canvasElement.querySelector('div[aria-label]:not([role])')).toBeNull();
  },
};

/** `accessibilityLabel` replaces what a static row says too. */
export const SpokenName: Story = {
  args: {value: '45 min', accessibilityLabel: 'Cut and finish takes 45 minutes'},
  parameters: {controls: {exclude: ['radius']}},
  play: async ({canvas, canvasElement}) => {
    await expect(canvas.getByText('Cut and finish takes 45 minutes')).toBeInTheDocument();
    await expect(canvasElement.querySelector('div[aria-label]:not([role])')).toBeNull();
  },
};

/** The drawn words stay part of the button's name (WCAG 2.5.3). */
export const Pressable: Story = {
  args: {label: 'Haircut', value: 'R$55.00', onPress: fn()},
  /* axe tags this rule experimental, so it is off unless a story asks for it. */
  parameters: {a11y: {config: {rules: [{id: 'label-content-name-mismatch', enabled: true}]}}},
  play: async ({args, canvas, userEvent}) => {
    const row = canvas.getByRole('button', {name: 'Haircut, R$55.00'});
    await expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
    /* The leader still starts one gap after the label. */
    const label = canvas.getByText('Haircut');
    const leader = canvas.getByText('R$55.00').previousElementSibling!;
    await expect(leader.getBoundingClientRect().left - label.getBoundingClientRect().right).toBeCloseTo(8, 0);
    await userEvent.click(row);
    await expect(args.onPress).toHaveBeenCalledOnce();
  },
};

/** A long label wraps; the value stays whole inside the row. */
export const LongLabel: Story = {
  args: {label: 'Full colour, cut, beard trim and a hot towel finish', value: '$128'},
  parameters: {controls: {exclude: ['radius']}},
  play: async ({canvas}) => {
    const value = canvas.getByText('$128');
    const label = canvas.getByText('Full colour, cut, beard trim and a hot towel finish').getBoundingClientRect();
    const row = value.parentElement!.getBoundingClientRect();
    await expect(value.getBoundingClientRect().right).toBeLessThanOrEqual(row.right);
    await expect(label.height).toBeGreaterThan(value.getBoundingClientRect().height);
    /* Wrapped lines keep clear of the rows above and below. */
    await expect(row.height).toBeGreaterThanOrEqual(label.height + 16);
  },
};

/** A word or a value with no break in it still stays inside the row. */
export const Unbroken: Story = {
  args: {label: 'Extraordinarilylongservicenamewithoutanyspaceinit', value: '$1,000,000.00 per year'},
  parameters: {controls: {exclude: ['radius']}},
  play: async ({args, canvas}) => {
    const value = canvas.getByText(args.value);
    const row = value.parentElement!;
    await expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
    await expect(value.getBoundingClientRect().right).toBeLessThanOrEqual(row.getBoundingClientRect().right);
  },
};

export const MenuBoard: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <View>
      <LeaderRow label="Cut" value="$24" />
      <LeaderRow label="Beard trim" value="$14" />
      <LeaderRow label="Cut and beard" value="$34" />
    </View>
  ),
};

/** `testID`, `accessibilityHint` and `aria-*` reach the row, pressable or not, as on `ListItem`. */
export const Passthrough: Story = {
  render: (args) => (
    <View>
      <LeaderRow {...args} testID="static-row" aria-live="polite" aria-label="Cut and finish costs 32 dollars" />
      <LeaderRow label="Beard trim" value="$18" onPress={() => {}} testID="press-row" accessibilityHint="Opens the booking form" aria-expanded={false} />
    </View>
  ),
  play: async ({canvas, canvasElement}) => {
    const row = await canvas.findByTestId('static-row');
    await expect(row).toHaveAttribute('aria-live', 'polite');
    /* `aria-label` names the row as `accessibilityLabel` does: once, in the hidden text, never on the plain div. */
    await expect(row).not.toHaveAttribute('aria-label');
    await expect(canvas.getByText('Cut and finish costs 32 dollars')).toBeInTheDocument();
    const button = canvas.getByRole('button', {name: 'Beard trim, $18'});
    await expect(button).toHaveAttribute('data-testid', 'press-row');
    await expect(button).toHaveAttribute('aria-description', 'Opens the booking form');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(canvasElement.querySelectorAll('[data-testid]')).toHaveLength(2);
  },
};
