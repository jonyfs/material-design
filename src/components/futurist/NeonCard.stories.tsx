import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {useTheme} from '../../theme/ThemeProvider';
import {expect, within} from 'storybook/test';
import {Icon} from '../core/Icon';
import {NeonCard} from './NeonCard';
import {futuristDecorator, OutsideFuturist} from './OutsideFuturist';
import {expectStateLayers} from '../../testing/expectStateLayer';

/** Child text in the theme's on-surface role, so it follows the contrast toolbar. */
function Label({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return <Text style={{color: colors.onSurface}}>{children}</Text>;
}

const VERDICT = "Fill, border and text are fine under any theme. The glow reads as emitted light only on a dark surface.";

const meta = {
  title: 'Futurist/NeonCard',
  tags: ['autodocs'],
  component: NeonCard,
  args: {accent: 'primary', alt: false, interactive: false},
  argTypes: {
    accent: {control: 'inline-radio', options: ['primary', 'secondary', 'tertiary']},
    alt: {control: 'boolean'},
    interactive: {control: 'boolean'},
    disabled: {control: 'boolean', description: 'Interactive only: no press, announced as disabled.', if: {arg: 'interactive'}},
    accessibilityLabel: {control: 'text', description: 'Interactive only: the button name.', if: {arg: 'interactive'}},
  },
  render: (args) => (
    <NeonCard {...args} style={{maxWidth: 360}}>
      <Label>Neon edge, glow on the container only</Label>
    </NeonCard>
  ),
  decorators: [futuristDecorator()],
} satisfies Meta<typeof NeonCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Secondary: Story = {args: {accent: 'secondary'}};
export const Tertiary: Story = {args: {accent: 'tertiary'}};
export const Mirrored: Story = {args: {alt: true}};
export const Interactive: Story = {args: {interactive: true, onPress: () => {}}};

/** The theme contract in the story: light and dark under a non-futurist theme (the Theme toolbar picks which). */
export const OutsideFuturistTheme: Story = {
  name: 'Outside the futurist theme',
  parameters: {outsideFuturist: true},
  render: (args, ctx) => (
    <OutsideFuturist globals={ctx.globals} verdict="partially" summary={VERDICT}>
      {() => (
        <View style={{gap: 24, padding: 8}}>
          <NeonCard {...args}><Label>Primary accent</Label></NeonCard>
          <NeonCard accent="tertiary" alt><Label>Tertiary accent, mirrored</Label></NeonCard>
        </View>
      )}
    </OutsideFuturist>
  ),
};

/** An interactive card takes an explicit accessible name and a disabled state, so an icon-only card is not an unnamed button. */
export const InteractiveNameAndDisabled: Story = {
  args: {interactive: true, onPress: () => {}, accessibilityLabel: 'Open reactor status', disabled: true},
  render: (args) => <NeonCard {...args} style={{maxWidth: 360}}><Icon name="bolt" /></NeonCard>,
  play: async ({canvasElement}) => {
    const card = await within(canvasElement).findByRole('button', {name: 'Open reactor status'});
    await expect(card).toHaveAttribute('aria-disabled', 'true');
    /* The M3 disabled look: the card is drawn at 38% opacity (#341). */
    await expect(getComputedStyle(card).opacity).toBe('0.38');
  },
};

/** Web: an interactive card shows hover, keyboard focus with the ring, and pressed, shaped like its diagonal corners, on either diagonal. */
export const InteractiveStateLayers: Story = {
  args: {interactive: true, onPress: () => {}},
  play: async ({canvas}) => {
    await expectStateLayers(await canvas.findByRole('button'));
  },
};
export const InteractiveStateLayersMirrored: Story = {...InteractiveStateLayers, args: {interactive: true, alt: true, onPress: () => {}}};

/** The toolbar's Mode `Both` inside the futurist frame: each column's futurist theme takes that column's mode. The
 *  scheme itself is the same in both modes, so the provider's mode is what tells them apart. */
export const LightAndDark: Story = {
  globals: {mode: 'both'},
  play: async ({canvasElement}) => {
    /* The innermost providers are the futurist ones: the column's theme wraps them. */
    const themes = Array.from(canvasElement.querySelectorAll<HTMLElement>('[data-md-mode]')).filter((t) => !t.querySelector('[data-md-mode]'));
    await expect(themes.map((t) => t.dataset.mdMode)).toEqual(['light', 'dark']);
    await expect(themes.map((t) => getComputedStyle(t).colorScheme)).toEqual(['light', 'dark']);
  },
};
