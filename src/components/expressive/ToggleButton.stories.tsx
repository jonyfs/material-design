import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {ToggleButton, ElevatedToggleButton, TonalToggleButton, OutlinedToggleButton} from './ToggleButton';
import {Icon} from '../core/Icon';
import {expect, within, waitFor, spyOn} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {ThemeContext, FALLBACK_THEME} from '../../theme/ThemeContext';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';

const meta = {
  title: 'Expressive/ToggleButton',
  tags: ['autodocs'],
  component: ToggleButton,
  args: {children: 'Favorite', variant: 'filled', size: 's', selected: false, disabled: false},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'elevated', 'tonal', 'outlined']},
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    selected: {control: 'boolean'},
    disabled: {control: 'boolean'},
    onChange: {action: 'change'},
  },
} satisfies Meta<typeof ToggleButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = {args: {selected: true}};
export const WithIcon: Story = {args: {icon: <Icon name="favorite" />}};
export const Disabled: Story = {args: {disabled: true}};
export const Interactive: Story = {
  render: (args) => {
    const [on, setOn] = React.useState(false);
    return <ToggleButton {...args} selected={on} onChange={setOn} />;
  },
};
export const Variants: Story = {
  render: (args) => (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
      <ToggleButton {...args}>Filled</ToggleButton>
      <ElevatedToggleButton {...args}>Elevated</ElevatedToggleButton>
      <TonalToggleButton {...args}>Tonal</TonalToggleButton>
      <OutlinedToggleButton {...args}>Outlined</OutlinedToggleButton>
    </View>
  ),
};

/** Under a theme with its own `typeface.plain` the label takes that family. */
export const CustomTypeface: Story = {
  decorators: [(Story) => (
    <ThemeContext.Provider value={{...FALLBACK_THEME, typeface: {...FALLBACK_THEME.typeface, plain: 'Acme Sans'}} as any}>
      <Story />
    </ThemeContext.Provider>
  )],
  play: async ({canvasElement}) => {
    await expect(getComputedStyle(within(canvasElement).getByText('Favorite')).fontFamily).toContain('Acme Sans');
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The toggle reaches 48dp tall, and 96dp at 200% text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Favorite'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Favorite'})), {height: 96, width: 48});
  },
};

/** The extended target is measured from the outer edge whatever the border: its inset reads the resolved border width,
    so an outlined xs toggle with a 2dp border from `style` still reaches 48dp (a hard-coded 1 left it 2dp short). */
export const HitTargetThickOutline: Story = {
  args: {variant: 'outlined', size: 'xs', style: {borderWidth: 2}},
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    const button = await within(canvasElement).findByRole('button', {name: 'Favorite'});
    await expect(getComputedStyle(button).borderTopWidth).toBe('2px');
    expectHitTarget(button, {height: 48, width: 48});
  },
};

/** Web: a toggle publishes aria-pressed in both states. Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaPressed: Story = {
  args: {selected: true},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-pressed="true"]')).not.toBeNull());
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the toggle button. */
export const StateLayersSelectedFilled: Story = {
  args: {selected: true, variant: 'filled'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the toggle button. */
export const StateLayersSelectedTonal: Story = {
  args: {selected: true, variant: 'tonal'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** An icon-only toggle with no `accessibilityLabel` has no accessible name: a development warning says so, once. */
export const WarnsWhenUnnamed: Story = {
  args: {children: undefined, icon: <Icon name="favorite" />, accessibilityLabel: undefined},
  // Intentionally unnamed: the story checks the warning for exactly this mistake.
  parameters: {a11y: {config: {rules: [{id: 'button-name', enabled: false}]}}},
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  play: async () => {
    const calls = () => (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('ToggleButton:'));
    await waitFor(() => expect(calls()).toHaveLength(1));
  },
};

/** Under StrictMode, which renders twice, the warning still prints once (#294). */
export const WarnsOnceUnderStrictMode: Story = {
  args: {children: undefined, icon: <Icon name="favorite" />, accessibilityLabel: undefined},
  // Intentionally unnamed: the story checks the warning for exactly this mistake.
  parameters: {a11y: {config: {rules: [{id: 'button-name', enabled: false}]}}},
  decorators: [(Story) => <React.StrictMode><Story /></React.StrictMode>],
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  play: async () => {
    const calls = () => (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('ToggleButton:'));
    await waitFor(() => expect(calls().length).toBeGreaterThan(0));
    await new Promise((r) => setTimeout(r, 100));
    await expect(calls()).toHaveLength(1);
  },
};

/** A labelled or text toggle does not warn. */
export const NoWarningWhenNamed: Story = {
  args: {children: undefined, icon: <Icon name="favorite" />, accessibilityLabel: 'Favorite'},
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  play: async ({canvasElement}) => {
    await within(canvasElement).findByRole('button', {name: 'Favorite'});
    const calls = (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('ToggleButton:'));
    await expect(calls).toHaveLength(0);
  },
};
