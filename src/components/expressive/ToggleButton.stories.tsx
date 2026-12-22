import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Animated, View} from '../../rn';
import {ToggleButton, ElevatedToggleButton, TonalToggleButton, OutlinedToggleButton} from './ToggleButton';
import {Icon} from '../core/Icon';
import {expect, userEvent, within, waitFor, spyOn} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {ThemeContext, FALLBACK_THEME} from '../../theme/ThemeContext';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';
import {expectDisabledTones, expectOutlinedDisabledTones} from '../../testing/expectDisabledTones';
import {toneOf, withToneProbes} from '../../testing/ToneProbes';
import {countAnimated} from '../../testing/motionProbe';
import {holdSprings} from '../../testing/holdSprings';
import {recordSprings} from '../../testing/recordSprings';
import {radiiOf, whilePressed} from '../../testing/buttonShape';

const meta = {
  title: 'Expressive/ToggleButton',
  tags: ['autodocs'],
  component: ToggleButton,
  args: {children: 'Favorite', variant: 'filled', size: 's', selected: false, disabled: false},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'elevated', 'tonal', 'outlined']},
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    shape: {control: 'select', options: ['round', 'square']},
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

const SIZES = ['xs', 's', 'm', 'l', 'xl'] as const;

/** Each size takes the whole type-scale role: xs and s labelLarge, m titleMedium, l headlineSmall, xl headlineLarge (#354). */
export const LabelTypeScale: Story = {
  argTypes: {size: {control: false}},
  render: (args) => (
    <View style={{gap: 12}}>
      {SIZES.map((size) => <ToggleButton key={size} {...args} size={size}>{`Label ${size}`}</ToggleButton>)}
    </View>
  ),
  play: async ({canvasElement}) => {
    const {labelLarge, titleMedium, headlineSmall, headlineLarge} = FALLBACK_THEME.typescale;
    const roles = {xs: labelLarge, s: labelLarge, m: titleMedium, l: headlineSmall, xl: headlineLarge};
    for (const size of SIZES) {
      const s = getComputedStyle(within(canvasElement).getByText(`Label ${size}`));
      const role = roles[size] as {fontSize: number; lineHeight: number; fontWeight: string; letterSpacing?: number};
      await expect([s.fontSize, s.lineHeight, s.fontWeight, s.letterSpacing], size)
        .toEqual([`${role.fontSize}px`, `${role.lineHeight}px`, role.fontWeight, role.letterSpacing ? `${role.letterSpacing}px` : 'normal']);
    }
  },
};

/** At every size a label that does not fit wraps inside the button, and larger text makes the button taller instead of
 *  spilling out of it. The minimum heights stay the M3 ones. */
export const GrowsWithText: Story = {
  argTypes: {size: {control: false}},
  render: (args) => (
    <View style={{gap: 12, width: 300}}>
      {SIZES.map((size) => <ToggleButton key={size} {...args} size={size}>{`Save every change now ${size}`}</ToggleButton>)}
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const heights = {xs: 32, s: 40, m: 56, l: 96, xl: 136};
    for (const size of SIZES) {
      const name = `Save every change now ${size}`;
      const button = await c.findByRole('button', {name});
      await expect(button.getBoundingClientRect().width, `${size} stays in its container`).toBeLessThanOrEqual(300.5);
      await expectGrowsWithText(button, c.getByText(name), heights[size]);
    }
  },
};

/** Disabled follows the M3 tones (#210): the container is on-surface at 12% and the content on-surface at 38%, each
 *  faded once, on and off. The root keeps full opacity (#353). */
export const DisabledTones: Story = {
  args: {disabled: true, icon: <Icon name="favorite" />},
  argTypes: {disabled: {control: false}, variant: {control: false}, selected: {control: false}},
  decorators: [withToneProbes],
  render: (args) => (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
      {(['filled', 'elevated', 'tonal', 'outlined'] as const).map((variant) => [false, true].map((selected) => {
        if (variant === 'outlined' && !selected) return null; // no container: see OutlinedDisabled
        const name = `${variant} ${selected ? 'on' : 'off'}`;
        return <ToggleButton key={name} {...args} variant={variant} selected={selected}>{name}</ToggleButton>;
      }))}
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const onSurface = toneOf(canvasElement, 'onSurface');
    const buttons = await c.findAllByRole('button');
    await expect(buttons).toHaveLength(7);
    for (const button of buttons) {
      const t = await expectDisabledTones(button, {content: 1, container: 1});
      await expect(getComputedStyle(t.container[0]!).backgroundColor).toBe(onSurface);
      await expect(getComputedStyle(within(button).getByText('favorite')).color).toBe(onSurface);
      await expect(getComputedStyle(button).boxShadow).toBe('none');
    }
  },
};

/** A disabled outlined toggle draws its outline in on-surface at 12% over exactly its border box, also with a thicker
 *  border from `style` (#353). */
export const OutlinedDisabled: Story = {
  args: {variant: 'outlined', disabled: true},
  argTypes: {disabled: {control: false}, variant: {control: false}},
  render: (args) => (
    <View style={{gap: 12}}>
      <ToggleButton {...args}>Thin</ToggleButton>
      <ToggleButton {...args} style={{borderWidth: 3}}>Thick</ToggleButton>
    </View>
  ),
  play: async ({canvasElement}) => {
    for (const name of ['Thin', 'Thick']) await expectOutlinedDisabledTones(await within(canvasElement).findByRole('button', {name}));
  },
};

/** The elevated toggle rests at level 1, as the elevated Button does (#354). */
export const ElevatedShadow: Story = {
  args: {variant: 'elevated'},
  play: async ({canvasElement}) => {
    await expect(getComputedStyle(await within(canvasElement).findByRole('button', {name: 'Favorite'})).boxShadow).not.toBe('none');
  },
};

const all = (r: number) => [r, r, r, r];

/** Selected takes the other corner: the M3 square one of the size from round, a pill from square. A press tightens both (#354). */
export const Shapes: Story = {
  argTypes: {size: {control: false}, shape: {control: false}, selected: {control: false}},
  render: (args) => (
    <View style={{gap: 12}}>
      {SIZES.map((size) => (
        <View key={size} style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
          {(['round', 'square'] as const).flatMap((shape) => [false, true].map((selected) => (
            <ToggleButton key={`${shape} ${selected}`} {...args} size={size} shape={shape} selected={selected}>{`${shape} ${selected ? 'on' : 'off'} ${size}`}</ToggleButton>
          )))}
        </View>
      ))}
    </View>
  ),
  play: async ({canvas}) => {
    const square = {xs: 12, s: 12, m: 16, l: 28, xl: 28};
    const pressed = {xs: 8, s: 8, m: 12, l: 16, xl: 16};
    for (const size of SIZES) {
      for (const [name, radius] of [['round off', 9999], ['round on', square[size]], ['square off', square[size]], ['square on', 9999]] as const) {
        const button = await canvas.findByRole('button', {name: `${name} ${size}`});
        await expect(radiiOf(button), `${name} ${size}`).toEqual(all(radius));
        await whilePressed(button, async () => { await waitFor(() => expect(radiiOf(button), `${name} ${size} pressed`).toEqual(all(pressed[size]))); });
      }
    }
  },
};

const held: Story['render'] = (args) => {
  const [on, setOn] = React.useState(false);
  return (
    <View style={{gap: 12, alignItems: 'flex-start'}}>
      <ToggleButton {...args} selected={on} onChange={setOn}>Follow</ToggleButton>
      <ToggleButton {...args} selected={on} disabled>Mirror</ToggleButton>
    </View>
  );
};

/** Selecting springs the corner on `standardFastSpatial`, and the fill of a disabled toggle follows its root. */
export const MorphsOnSelect: Story = {
  argTypes: {selected: {control: false}, disabled: {control: false}},
  render: held!,
  play: async ({canvas}) => {
    const mirror = await canvas.findByRole('button', {name: 'Mirror'});
    const hold = holdSprings(Animated, 0.5);
    const springs = recordSprings({land: true}); // over the hold: it reads the config and lets the hold place the value
    try {
      await userEvent.click(canvas.getByRole('button', {name: 'Follow'}));
      await waitFor(() => expect(radiiOf(mirror), 'half way from a 20dp pill to 12dp').toEqual(all(16)));
      await expect(radiiOf(mirror.firstElementChild as HTMLElement)).toEqual(all(16));
      await expect(springs.configs[0]).toMatchObject({stiffness: FALLBACK_THEME.motion.spring.standardFastSpatial.stiffness});
    } finally {
      springs.restore();
      hold.restore();
    }
  },
};

/** Under reduced motion the corner jumps to the selected one. */
export const MorphReducedMotion: Story = {
  argTypes: {selected: {control: false}, disabled: {control: false}},
  render: held!,
  globals: {motion: 'reduced'},
  play: async ({canvas}) => {
    const probe = countAnimated(Animated);
    try {
      await userEvent.click(await canvas.findByRole('button', {name: 'Follow'}));
      for (const name of ['Follow', 'Mirror']) await waitFor(() => expect(radiiOf(canvas.getByRole('button', {name}))).toEqual(all(12)));
      await expect(probe.calls.spring).toBe(0);
    } finally {
      probe.restore();
    }
  },
};
