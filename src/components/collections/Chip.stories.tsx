import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {state} from '../../theme/tokens.js';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Chip, ChipSet} from './Chip';
import {View} from '../../rn';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';

const meta = {
  title: 'Collections/Chip',
  tags: ['autodocs'],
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

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** A short label and the close button each reach 48dp tall at normal text size, and 96dp at 200%. The close button is 48dp wide: it takes the gap to the label and part of the label, never its centre. */
export const HitTarget: Story = {
  args: {variant: 'input', label: 'Ana', touchSlop: 8, onClose: () => {}},
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    /* The label's width is measured after layout, so its sideways reach settles a frame later. */
    await waitFor(() => expectHitTarget(c.getByRole('button', {name: 'Ana'}), {height: 48, width: 34}));
    expectHitTarget(await c.findByRole('button', {name: /remove/i}), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  args: {variant: 'input', label: 'Ana', touchSlop: 8, onClose: () => {}},
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    /* The label's width is measured after layout, so its sideways reach settles a frame later. */
    await waitFor(() => expectHitTarget(c.getByRole('button', {name: 'Ana'}), {height: 96, width: 34}));
    expectHitTarget(await c.findByRole('button', {name: /remove/i}), {height: 96, width: 48});
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="button"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[0]);
  },
};

/** Disabled follows M3: the chip itself stays opaque, its content is 38% and its outline 12% (not the whole chip at 38%). */
export const DisabledTokens: Story = {
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const chip = await within(canvasElement).findByRole('button');
    await expect(Number(getComputedStyle(chip).opacity)).toBe(1);
    const opacities = [...chip.querySelectorAll('*')].map((n) => Number(getComputedStyle(n).opacity));
    await expect(opacities.some((o) => Math.abs(o - state.disabledContent) < 0.005)).toBe(true);
    await expect(opacities.some((o) => Math.abs(o - state.disabledContainer) < 0.005)).toBe(true);
  },
};

/** Text scale 2x (toolbar global): the chip is 32dp at least and grows with its label instead of clipping it. */
export const TextScale2x: Story = {
  globals: {textScale: '2'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const chip = c.getByRole('button', {name: 'Add reminder'});
    await expectGrowsWithText(chip, c.getByText('Add reminder'), 32);
  },
};
