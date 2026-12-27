import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor} from 'storybook/test';
import {Animated, Pressable, StyleSheet, Text, View} from '../rn';
import {useTheme} from '../theme/ThemeContext';
import {expectFocusRing, expectStateLayers, findStateLayers} from '../testing/expectStateLayer';
import {SplitButton} from './expressive/SplitButton';
import type {PressState} from './pressState';
import {withKeyboardFocus} from '../rnPressable';
import {NativeFocusRing, StateLayer} from './StateLayer';

type HostProps = {
  /** Corner radius of the host, the layer and the ring. */
  radius: number;
  /** Square off the inline-end corners, as the leading half of a split button does. */
  uneven: boolean;
  label?: string;
};

const END_CORNERS = {borderTopEndRadius: 4, borderBottomEndRadius: 4};
const styles = StyleSheet.create({
  host: {minHeight: 48, paddingHorizontal: 24, alignSelf: 'flex-start', alignItems: 'center', justifyContent: 'center'},
});

/** A pressable that draws nothing but its container: every tint and ring comes from `StateLayer`. */
function Host({radius, uneven, label = 'Host'}: HostProps) {
  const {colors, typescale} = useTheme();
  const corners = uneven ? END_CORNERS : undefined;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} style={[styles.host, {borderRadius: radius, backgroundColor: colors.secondaryContainer}, corners]}>
      {({pressed, hovered, focused}: PressState) => (
        <>
          <StateLayer color={colors.onSecondaryContainer} radius={radius} corners={corners} pressed={pressed} hovered={hovered} focused={focused} />
          <Text style={[typescale.labelLarge, {color: colors.onSecondaryContainer}]}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}

/**
 * The shared hover, focus and press layer with its keyboard focus ring. It is machinery for the components, not a public
 * primitive: it fills the pressable it is placed in and takes that pressable's `radius`. Hover, press or Tab to the host to see it.
 */
const meta = {
  title: 'Core/StateLayer',
  tags: ['autodocs'],
  component: Host,
  args: {radius: 24, uneven: false},
  argTypes: {
    radius: {control: {type: 'range', min: 0, max: 24, step: 2}},
    uneven: {control: 'boolean'},
    label: {control: 'text'},
  },
  decorators: [(Story) => <View style={{padding: 16}}><Story /></View>],
} satisfies Meta<typeof Host>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({canvas}) => { await expectStateLayers(canvas.getByRole('button')); },
};

const CORNERS = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius'] as const;
const cornersOf = (el: Element) => CORNERS.map((k) => parseFloat(getComputedStyle(el)[k]));
const ringOf = (host: Element) => host.querySelector<HTMLElement>('[data-focus-ring]')!;

/** Keyboard focus on `host`, with its ring decided. */
async function focusByKeyboard(host: HTMLElement) {
  await userEvent.keyboard('{Shift}');
  host.focus({preventScroll: true});
  await waitFor(() => expect(ringOf(host)).not.toBeNull());
  await waitFor(() => expect(ringOf(host).dataset.focusRing).not.toBe('pending'));
}

/** The layer has the host's corners one by one, and the ring the same corners grown by its 5dp offset. In RTL the squared corners swap sides. */
export const UnevenCorners: Story = {
  args: {uneven: true},
  render: (args) => (
    <View style={{gap: 24}}>
      <Host {...args} label="Left to right" />
      <View {...{dir: 'rtl'}}><Host {...args} label="Right to left" /></View>
    </View>
  ),
  play: async ({canvas}) => {
    const ltr = canvas.getByRole('button', {name: 'Left to right'});
    const rtl = canvas.getByRole('button', {name: 'Right to left'});
    await expect(cornersOf(ltr)).toEqual([24, 4, 4, 24]);
    await expect(cornersOf(rtl)).toEqual([4, 24, 24, 4]);
    for (const host of [ltr, rtl]) {
      await focusByKeyboard(host);
      await expect(cornersOf(findStateLayers(host)[0]!)).toEqual(cornersOf(host));
      await waitFor(() => expect(ringOf(host).dataset.focusRing).toBe('outer-visible'));
      await expect(cornersOf(ringOf(host))).toEqual(cornersOf(host).map((r) => r + 5));
    }
  },
};

/** Corners passed in the layer's own `style`, as Button does for the halves of a SplitButton, shape the ring as well. */
export const CornersInStyle: Story = {
  parameters: {controls: {disable: true}},
  render: () => <SplitButton label="Reply" />,
  play: async ({canvas}) => {
    for (const host of canvas.getAllByRole('button')) {
      await focusByKeyboard(host);
      await waitFor(() => expect(ringOf(host).dataset.focusRing).toBe('outer-visible'));
      await expect(new Set(cornersOf(host)).size).toBe(2);
      await expect(cornersOf(ringOf(host))).toEqual(cornersOf(host).map((r) => r + 5));
    }
  },
};

const morph = {radius: new Animated.Value(24), renders: 0};
function MorphingHost() {
  const {colors, typescale} = useTheme();
  morph.renders += 1;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Morph">
      {({pressed, hovered, focused}: PressState) => (
        <Animated.View style={[styles.host, {borderRadius: morph.radius, backgroundColor: colors.secondaryContainer}, END_CORNERS]}>
          <StateLayer color={colors.onSecondaryContainer} radius={morph.radius} corners={END_CORNERS} pressed={pressed} hovered={hovered} focused={focused} />
          <Text style={[typescale.labelLarge, {color: colors.onSecondaryContainer}]}>Morph</Text>
        </Animated.View>
      )}
    </Pressable>
  );
}

/** An Animated radius drives the layer and the ring with the host, frame by frame, without rendering the host. Corners given by the host stay put. */
export const AnimatedRadius: Story = {
  parameters: {controls: {disable: true}},
  render: () => <MorphingHost />,
  play: async ({canvas}) => {
    const host = canvas.getByRole('button');
    await focusByKeyboard(host);
    const layer = () => findStateLayers(host)[0]!;
    const before = morph.renders;
    for (const r of [24, 16, 8]) {
      morph.radius.setValue(r);
      await waitFor(() => expect(cornersOf(layer())).toEqual([r, 4, 4, r]));
      await waitFor(() => expect(cornersOf(ringOf(host))).toEqual([r + 5, 9, 9, r + 5]));
    }
    await expect(morph.renders).toBe(before);
    morph.radius.setValue(24);
  },
};

/**
 * A control that takes focus (without scrolling, as the modal focus hook does) while its sheet is still outside the window: the ring cannot be outward there, so it is inset and the browser
 * outline stays. Once the sheet arrives the ring is measured again, with focus never leaving the control.
 */
export const FocusedWhileSlidingIn: Story = {
  parameters: {controls: {disable: true}},
  render: (args) => <View testID="sheet" style={{transform: [{translateX: -4000}]}}><Host {...args} /></View>,
  play: async ({canvas}) => {
    const host = canvas.getByRole('button');
    const sheet = canvas.getByTestId('sheet');
    await focusByKeyboard(host);
    await expect(ringOf(host).dataset.focusRing).toBe('inset');
    for (const x of [-2000, -40, 0]) sheet.style.transform = `translateX(${x}px)`;
    await waitFor(() => expect(ringOf(host).dataset.focusRing).toBe('outer-visible'));
    await expect(document.activeElement).toBe(host);
    expectFocusRing(host);
  },
};

function Bar({children, tall}: {children: React.ReactNode; tall?: boolean}) {
  const {colors} = useTheme();
  return <View style={{backgroundColor: colors.inverseSurface, paddingHorizontal: 16, paddingVertical: tall ? 16 : 0, borderRadius: 4}}>{children}</View>;
}

/**
 * The ring is read against what it really lies on. In a dark bar as tall as the control it would leave the bar for the light page, where no
 * one colour reads 3:1 on both: it goes inset. In a taller bar the outward ring stays inside and stays outward.
 */
export const RingLeavesTheBar: Story = {
  parameters: {controls: {disable: true}},
  render: (args) => (
    <View style={{gap: 24}}>
      <Bar><Host {...args} label="Tight bar" /></Bar>
      <Bar tall><Host {...args} label="Tall bar" /></Bar>
    </View>
  ),
  play: async ({canvas}) => {
    for (const [name, mode] of [['Tight bar', 'inset'], ['Tall bar', 'outer-visible']] as const) {
      const host = canvas.getByRole('button', {name});
      await focusByKeyboard(host);
      await waitFor(() => expectFocusRing(host));
      await expect(ringOf(host).dataset.focusRing).toBe(mode);
    }
  },
};

/** Many hosts are on screen at once, so a layer at rest adds no element at all. */
export const NothingAtRest: Story = {
  parameters: {controls: {disable: true}},
  render: () => <View testID="idle">{Array.from({length: 50}, (_, i) => <StateLayer key={i} radius={i} corners={END_CORNERS} pressed={false} />)}</View>,
  play: async ({canvas}) => { await expect(canvas.getByTestId('idle').childElementCount).toBe(0); },
};

/* What React Native's own `Pressable` does on device, which react-native-web's does not: it hands every focus event to
   `onFocus`, a nested control's included. */
function PlainPressable({children, style, disabled: _disabled, ...rest}: any) {
  const state = {pressed: false};
  return (
    <View tabIndex={0} {...rest} style={typeof style === 'function' ? style(state) : style}>
      {typeof children === 'function' ? children(state) : children}
    </View>
  );
}
const FocusAware = withKeyboardFocus(PlainPressable);

/* The device branch of the seam's `Pressable`, run here on the web: the ring is drawn from the `focused` it reports. */
function DeviceHost({label = 'Device host', outward = false, nested = false}: {label?: string; outward?: boolean; nested?: boolean}) {
  const {colors, typescale} = useTheme();
  const [disabled, setDisabled] = React.useState(false);
  return (
    /* With a control inside, the host takes no button role: a button cannot hold another one. */
    <FocusAware disabled={disabled} testID="device-host" accessibilityRole={nested ? undefined : 'button'} accessibilityLabel={nested ? undefined : label}
      {...({onKeyDown: (e: {key: string}) => { if (e.key === 'x') setDisabled(true); }} as object)}
      style={[styles.host, {borderRadius: 24, backgroundColor: colors.primary}]}>
      {({focused}: PressState) => (
        <>
          {focused ? <NativeFocusRing color={colors.onPrimary} secondary={colors.secondary} radius={24} corners={undefined} outward={outward} /> : null}
          <Text style={[typescale.labelLarge, {color: colors.onPrimary}]}>{label}</Text>
          {nested ? (
            <View accessibilityRole="button" {...({tabIndex: 0} as object)}>
              <Text style={[typescale.labelSmall, {color: colors.onPrimary}]}>Nested control</Text>
            </View>
          ) : null}
        </>
      )}
    </FocusAware>
  );
}

const nativeRingOf = (el: HTMLElement) => el.querySelector<HTMLElement>('[data-testid="native-focus-ring"]');

/** On a device a focused pressable draws a 3dp ring 2dp inside itself, in its content colour. */
export const DeviceFocusRing: Story = {
  render: () => <DeviceHost />,
  play: async ({canvas}) => {
    const host = canvas.getByRole('button', {name: 'Device host'});
    await expect(nativeRingOf(host)).toBeNull();
    host.focus();
    await waitFor(() => expect(nativeRingOf(host)).not.toBeNull());
    const [ring, box] = [nativeRingOf(host)!.getBoundingClientRect(), host.getBoundingClientRect()];
    await expect(getComputedStyle(nativeRingOf(host)!).borderTopWidth).toBe('3px');
    await expect([ring.left - box.left, ring.top - box.top, box.right - ring.right, box.bottom - ring.bottom]).toEqual([2, 2, 2, 2]);
    host.blur();
    await waitFor(() => expect(nativeRingOf(host)).toBeNull());
  },
};

/** Focus on a control inside the pressable is not the pressable's focus: only one ring at a time. */
export const DeviceNestedFocus: Story = {
  render: () => <DeviceHost nested />,
  play: async ({canvas}) => {
    const host = canvas.getByTestId('device-host');
    const inner = canvas.getByRole('button', {name: 'Nested control'});
    inner.focus();
    await expect(document.activeElement).toBe(inner);
    await new Promise((done) => requestAnimationFrame(done));
    await expect(nativeRingOf(host)).toBeNull();
  },
};

/** A pressable that is disabled while it holds focus drops its ring. */
export const DeviceFocusDisabled: Story = {
  render: () => <DeviceHost />,
  play: async ({canvas, userEvent: user}) => {
    const host = canvas.getByRole('button', {name: 'Device host'});
    host.focus();
    await waitFor(() => expect(nativeRingOf(host)).not.toBeNull());
    await user.keyboard('x');
    await waitFor(() => expect(nativeRingOf(host)).toBeNull());
    await expect(document.activeElement).toBe(host);
  },
};

/** A host too small for an inset ring, such as a slider handle, keeps it outside. */
export const DeviceFocusRingOutward: Story = {
  render: () => <DeviceHost outward />,
  play: async ({canvas}) => {
    const host = canvas.getByRole('button', {name: 'Device host'});
    host.focus();
    await waitFor(() => expect(nativeRingOf(host)).not.toBeNull());
    await expect(nativeRingOf(host)!.getBoundingClientRect().width).toBe(host.getBoundingClientRect().width + 10);
  },
};
