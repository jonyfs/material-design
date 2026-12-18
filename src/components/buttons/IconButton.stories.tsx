import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {IconButton} from './IconButton';
import {Icon} from '../core/Icon';
import {expect, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectOutlinedDisabledTones} from '../../testing/expectDisabledTones';
import {View} from '../../rn';

const meta = {
  title: 'Buttons/IconButton',
  tags: ['autodocs'],
  component: IconButton,
  args: {variant: 'standard', icon: <Icon name="favorite" />, accessibilityLabel: 'Add to favorites'},
  argTypes: {
    variant: {control: 'select', options: ['standard', 'filled', 'tonal', 'outlined']},
    disabled: {control: 'boolean'},
    selected: {control: 'boolean'},
    size: {control: 'number'},
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const Tonal: Story = {args: {variant: 'tonal'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const Disabled: Story = {args: {variant: 'filled', disabled: true}};
/** Web: a disabled outlined icon button keeps its root at full opacity, fades the icon once to 38%,
 *  and draws the outline in onSurface at 12% over exactly the button's border box (#230). */
export const OutlinedDisabled: Story = {
  args: {variant: 'outlined', disabled: true},
  play: async ({canvasElement}) => {
    await expectOutlinedDisabledTones(await within(canvasElement).findByRole('button', {name: 'Add to favorites'}));
  },
};
export const Selected: Story = {args: {variant: 'filled', selected: true}};

export const Toggle: Story = {
  args: {variant: 'tonal', selectedIcon: <Icon name="favorite" filled />},
  render: (args) => {
    const [selected, setSelected] = React.useState(false);
    return <IconButton {...args} selected={selected} onPress={() => setSelected((s) => !s)} />;
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The button reaches 48dp square, and 96dp tall at 200% text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Add to favorites'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Add to favorites'})), {height: 96, width: 48});
  },
};

/** Web: a toggle publishes aria-pressed and a disabled button publishes aria-disabled. */
export const AriaState: Story = {
  args: {variant: 'filled', selected: true, disabled: true},
  play: async ({canvasElement}) => {
    const b = await within(canvasElement).findByRole('button', {name: 'Add to favorites'});
    await expect(b).toHaveAttribute('aria-pressed', 'true');
    await expect(b).toHaveAttribute('aria-disabled', 'true');
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the icon button. */
export const StateLayersFilled: Story = {
  args: {variant: 'filled'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the icon button. */
export const StateLayersTonal: Story = {
  args: {variant: 'tonal'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};
