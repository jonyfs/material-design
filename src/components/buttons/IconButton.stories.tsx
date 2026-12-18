import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {IconButton} from './IconButton';
import {Icon} from '../core/Icon';
import {expect, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';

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

/* Paints whatever colour IconButton hands it, so a play test can read the colour the icon really got. */
function ColorProbe({color, testID = 'color-probe'}: {color?: string; size?: number; testID?: string}) {
  return <View testID={testID} style={{width: 24, height: 24, backgroundColor: color}} />;
}

/** An icon that names its own colour keeps it: the variant tint only fills in a colour the caller left out. Disabled is the exception, on-surface at 38%. */
export const CallerColor: Story = {
  args: {variant: 'filled'},
  render: (args) => {
    const {colors} = useTheme();
    return (
      <View style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}>
        <IconButton {...args} icon={<ColorProbe color={colors.tertiary} />} />
        <ColorProbe color={colors.tertiary} testID="reference" />
        <IconButton {...args} disabled accessibilityLabel="Disabled" icon={<ColorProbe color={colors.tertiary} testID="disabled-probe" />} />
        <ColorProbe color={colors.onSurface} testID="disabled-reference" />
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const probe = await c.findByTestId('color-probe');
    const reference = getComputedStyle(c.getByTestId('reference')).backgroundColor;
    await expect(getComputedStyle(probe).backgroundColor).toBe(reference);
    const disabledReference = getComputedStyle(c.getByTestId('disabled-reference')).backgroundColor;
    await expect(getComputedStyle(c.getByTestId('disabled-probe')).backgroundColor).toBe(disabledReference);
  },
};
