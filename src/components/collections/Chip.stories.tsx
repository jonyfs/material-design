import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {state} from '../../theme/tokens.js';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Chip, ChipSet} from './Chip';
import {View} from '../../rn';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Collections/Chip',
  tags: ['autodocs'],
  component: Chip,
  args: {label: 'Add reminder', variant: 'assist'},
  argTypes: {
    variant: {control: 'select', options: ['assist', 'filter', 'input', 'suggestion']},
    selected: {control: 'boolean'},
    disabled: {control: 'boolean'},
    /* M3 has no elevated input chip, so the control is hidden there. */
    elevated: {control: 'boolean', if: {arg: 'variant', neq: 'input'}},
    icon: {control: 'text'},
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

function OddTheme({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  return <ThemeContext.Provider value={{...theme, shape: {...theme.shape, small: 13}, state: {...theme.state, disabledContainer: 0.2, disabledContent: 0.5}}}>{children}</ThemeContext.Provider>;
}
/** The corners come from the theme's `shape.small` and the disabled opacities from its `state`, not from the static tokens. */
export const ThemeShapeAndState: Story = {
  render: () => (
    <OddTheme>
      <ChipSet>
        <Chip label="Nearby" />
        <Chip variant="input" label="Jane" onClose={() => {}} />
        <Chip label="Closed" disabled />
      </ChipSet>
    </OddTheme>
  ),
  play: async ({canvas}) => {
    const radius = (el: Element) => getComputedStyle(el).borderTopLeftRadius;
    const jane = canvas.getByRole('button', {name: 'Jane'});
    const closed = canvas.getByRole('button', {name: 'Closed'});
    await expect(radius(canvas.getByRole('button', {name: 'Nearby'}))).toBe('13px');
    await expect(radius(jane)).toBe('13px');
    await expect(radius(jane.parentElement!)).toBe('13px');
    const layers = [...closed.querySelectorAll('div')].map((n) => getComputedStyle(n));
    await expect(layers.find((cs) => cs.opacity === '0.2')?.borderTopLeftRadius).toBe('13px');
    await expect(layers.some((cs) => cs.opacity === '0.5')).toBe(true);
  },
};

/** Web: the remove button of an input chip shows hover, keyboard focus with the ring, and pressed, whether or not the chip itself can be pressed (light and dark). */
export const RemoveStateLayers: Story = {
  render: () => (
    <View style={{padding: 16, gap: 16, alignItems: 'flex-start'}}>
      <Chip variant="input" label="Ana" onPress={() => {}} onClose={() => {}} />
      <Chip variant="input" label="Bruno" onClose={() => {}} />
    </View>
  ),
  play: async ({canvas}) => {
    for (const name of [/remove ana/i, /remove bruno/i]) await expectStateLayers(await canvas.findByRole('button', {name}));
  },
};
export const RemoveStateLayersDark: Story = {...RemoveStateLayers, globals: {mode: 'dark'}};

/** An element icon is drawn like a string icon: 18dp and tinted by the chip, in both layouts. */
export const NodeIcon: Story = {
  render: () => (
    <ChipSet>
      <Chip label="Named" icon="star" />
      <Chip label="Element" icon={<Icon name="star" />} />
      <Chip variant="input" label="Closable" icon={<Icon name="star" />} onClose={() => {}} />
    </ChipSet>
  ),
  play: async ({canvas}) => {
    const star = (name: string) => [...canvas.getByRole('button', {name}).querySelectorAll<HTMLElement>('*')].find((n) => n.textContent === 'star' && n.children.length === 0)!;
    const named = getComputedStyle(star('Named'));
    for (const name of ['Element', 'Closable']) {
      const cs = getComputedStyle(star(name));
      await expect(cs.fontSize).toBe('18px');
      await expect(cs.color).toBe(named.color);
    }
  },
};

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

function ElevatedChips() {
  const {colors} = useTheme();
  return (
    <View style={{padding: 16, gap: 8, alignItems: 'flex-start'}} testID="elevated" {...{dataSet: {low: rgb(colors.surfaceContainerLow), selected: rgb(colors.secondaryContainer)}}}>
      <Chip elevated label="Nearby" />
      <Chip elevated variant="filter" label="Open now" selected />
      <Chip elevated label="Closed" disabled />
      <Chip label="Flat" />
      <Chip elevated variant="input" label="Ana" onClose={() => {}} />
    </View>
  );
}
/** M3 elevated chip: `surfaceContainerLow` (`secondaryContainer` when selected) at elevation 1, no outline; level 2 on hover; flat when disabled. */
export const Elevated: Story = {
  render: () => <ElevatedChips />,
  play: async ({canvas}) => {
    const root = canvas.getByTestId('elevated');
    const chip = (name: string) => canvas.getByRole('button', {name});
    const css = (name: string) => getComputedStyle(chip(name));
    await expect(css('Nearby').backgroundColor).toBe(root.dataset.low);
    await expect(css('Nearby').borderTopWidth).toBe('0px');
    await expect(css('Nearby').borderTopLeftRadius).toBe('8px');
    await expect(css('Nearby').boxShadow).not.toBe('none');
    await expect(css('Flat').boxShadow).toBe('none');
    await expect(css('Open now').backgroundColor).toBe(root.dataset.selected);
    await expect(css('Open now').boxShadow).not.toBe('none');
    await expect(chip('Open now')).toHaveAttribute('aria-pressed', 'true');
    await expect(css('Closed').boxShadow).toBe('none');
    await expect(css('Closed').borderTopWidth).toBe('0px');
    /* Input chips are not elevated (M3): `elevated` leaves the outline and adds no shadow. The host is the chip, around its two buttons. */
    const input = getComputedStyle(chip('Ana').parentElement!);
    await expect(input.borderTopWidth).toBe('1px');
    await expect(input.boxShadow).toBe('none');
    const rest = css('Nearby').boxShadow;
    await userEvent.hover(chip('Nearby'));
    await waitFor(() => expect(css('Nearby').boxShadow).not.toBe(rest));
    await userEvent.unhover(chip('Nearby'));
    await waitFor(() => expect(css('Nearby').boxShadow).toBe(rest));
  },
};
export const ElevatedDark: Story = {...Elevated, globals: {mode: 'dark'}};
