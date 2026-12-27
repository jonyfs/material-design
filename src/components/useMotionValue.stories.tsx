import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {Animated, View} from '../rn';
import {motion} from '../theme/tokens.js';
import {REDUCED_QUERY} from '../reducedMotion';
import {toRNSpring} from '../theme/spring.js';
import {useTheme} from '../theme/ThemeContext';
import {Button} from './buttons/Button';
import {useMotionValue} from './useMotionValue';

type SpringName = keyof typeof motion.spring;
const SPRINGS = Object.keys(motion.spring) as SpringName[];

/** A box that moves (spatial) and recolours (effects). Two kinds of motion, so two values. */
function MotionValueDemo({spatialSpring, effectsSpring}: {spatialSpring: SpringName; effectsSpring: SpringName}) {
  const {colors, motion: tokens} = useTheme();
  const [on, setOn] = React.useState(false);
  const x = useMotionValue(on ? 160 : 0, {spring: tokens.spring[spatialSpring], kind: 'spatial'});
  const tint = useMotionValue(on ? 1 : 0, {spring: tokens.spring[effectsSpring], kind: 'effects'});
  return (
    <View style={{alignItems: 'flex-start', gap: 16}}>
      <Button onPress={() => setOn((v) => !v)}>Toggle</Button>
      <Animated.View
        testID="motion-box"
        style={{
          width: 56, height: 56, borderRadius: 16, transform: [{translateX: x}],
          backgroundColor: tint.interpolate({inputRange: [0, 1], outputRange: [colors.surfaceContainerHighest, colors.primary], extrapolate: 'clamp'}),
        }}
      />
    </View>
  );
}

/**
 * `useMotionValue(target, {spring, kind})` is the shared spring: it follows `target`, retargets mid-flight and
 * holds the reduced-motion policy. Under reduced motion (the Motion toolbar) the box jumps and still recolours smoothly.
 */
const meta = {
  title: 'Motion/useMotionValue',
  tags: ['autodocs'],
  component: MotionValueDemo,
  args: {spatialSpring: 'expressiveDefaultSpatial', effectsSpring: 'expressiveSlowEffects'},
  argTypes: {
    spatialSpring: {control: 'select', options: SPRINGS.filter((s) => s.endsWith('Spatial'))},
    effectsSpring: {control: 'select', options: SPRINGS.filter((s) => s.endsWith('Effects'))},
  },
} satisfies Meta<typeof MotionValueDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

type Spring = {value: any; config: any; start: () => void};

/**
 * Under Vitest react-native-web's mock `spring` lands instantly, so a flight cannot be observed. This parks each
 * spring half way to its target without finishing, and records it and every `stopAnimation` on its value.
 */
function holdSprings() {
  const animated = Animated as any;
  const original = animated.spring;
  const log: string[] = [];
  const springs: Spring[] = [];
  animated.spring = (value: any, config: any) => ({
    start: () => {
      if (!springs.some((s) => s.value === value)) {
        const stop = value.stopAnimation.bind(value);
        value.stopAnimation = (cb?: (v: number) => void) => { log.push('stop'); stop(cb); };
      }
      springs.push({value, config, start: () => {}});
      log.push(`spring:${config.toValue}`);
      value.setValue((value.__getValue() + config.toValue) / 2);
    },
  });
  return {log, springs, restore: () => { animated.spring = original; }};
}

const boxX = (box: HTMLElement) => new DOMMatrix(getComputedStyle(box).transform).m41;
const background = (box: HTMLElement) => getComputedStyle(box).backgroundColor;

/** Both values start at their target without animating, then spring on the token's values converted for React Native. */
export const SpringsOnTheTokens: Story = {
  beforeEach: () => {
    (globalThis as any).__mdReducedMotion = false;
    return () => { delete (globalThis as any).__mdReducedMotion; };
  },
  play: async ({canvasElement, args, step}) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByText('Toggle');
    const box = canvas.getByTestId('motion-box');
    const probe = holdSprings();
    try {
      toggle.click();
      await waitFor(() => expect(probe.springs).toHaveLength(2));
      await step('each spring is the token through toRNSpring, on the JS driver', async () => {
        await expect(probe.springs[0]!.config).toEqual({toValue: 160, ...toRNSpring(motion.spring[args.spatialSpring]), useNativeDriver: false});
        await expect(probe.springs[1]!.config).toEqual({toValue: 1, ...toRNSpring(motion.spring[args.effectsSpring]), useNativeDriver: false});
      });
      await step('a new target mid-flight springs from where the value is, without stopping it first', async () => {
        await expect(boxX(box)).toBe(80);
        toggle.click();
        await waitFor(() => expect(probe.springs).toHaveLength(4));
        await expect(boxX(box)).toBe(40);
        await expect(probe.log).toEqual(['spring:160', 'spring:1', 'spring:0', 'spring:0']);
      });
    } finally {
      probe.restore();
    }
  },
};

/** Reduced motion: the position snaps with no spring, the colour keeps its spring. */
export const ReducedKeepsEffects: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByText('Toggle');
    const box = canvas.getByTestId('motion-box');
    const before = background(box);
    const probe = holdSprings();
    try {
      toggle.click();
      await waitFor(() => expect(boxX(box)).toBe(160));
      await expect(probe.log).toEqual(['spring:1']);
      await expect(background(box)).not.toBe(before);
    } finally {
      probe.restore();
    }
  },
};

const ignored = {parameters: {controls: {disable: true}}};

/** A new spring object on every render must not restart the motion, and mounting must not animate. */
function RerenderDemo() {
  const [n, setN] = React.useState(0);
  const x = useMotionValue(24, {spring: {damping: 1, stiffness: 800, mass: 1}, kind: 'spatial'});
  return (
    <View style={{alignItems: 'flex-start', gap: 16}}>
      <Button onPress={() => setN(n + 1)}>{`Renders ${n}`}</Button>
      <Animated.View testID="motion-box" style={{width: 24, height: 24, transform: [{translateX: x}]}} />
    </View>
  );
}
export const RerenderDoesNotRestart: Story = {
  ...ignored,
  render: () => <RerenderDemo />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const probe = holdSprings();
    try {
      (await canvas.findByText('Renders 0')).click();
      await canvas.findByText('Renders 1');
      await expect(probe.log).toEqual([]);
      await expect(boxX(canvas.getByTestId('motion-box'))).toBe(24);
    } finally {
      probe.restore();
    }
  },
};

function FromDemo() {
  const {motion: tokens} = useTheme();
  const [n, setN] = React.useState(0);
  const x = useMotionValue(96, {spring: tokens.spring.expressiveDefaultSpatial, kind: 'spatial', from: 24 + n});
  return (
    <View style={{alignItems: 'flex-start', gap: 16}}>
      <Button onPress={() => setN(n + 1)}>{`Renders ${n}`}</Button>
      <Animated.View testID="motion-box" style={{width: 24, height: 24, transform: [{translateX: x}]}} />
    </View>
  );
}
let fromProbe: ReturnType<typeof holdSprings>;
/** With `from` the value mounts there and springs to the target once. A later `from` is ignored. */
export const StartsFrom: Story = {
  ...ignored,
  globals: {motion: 'full'},
  render: () => <FromDemo />,
  beforeEach: () => {
    fromProbe = holdSprings();
    return fromProbe.restore;
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(fromProbe.log).toEqual(['spring:96']));
    await expect(boxX(canvas.getByTestId('motion-box'))).toBe(60); // half way from 24 to 96
    (await canvas.findByText('Renders 0')).click();
    await canvas.findByText('Renders 1');
    await expect(fromProbe.log).toEqual(['spring:96']);
    await expect(boxX(canvas.getByTestId('motion-box'))).toBe(60);
  },
};

/**
 * React runs a new component's effects twice only when the `StrictMode` above it was already mounted, so wrapping
 * the story alone would check nothing: the demo mounts in a second commit.
 */
function MountedLater({children}: {children: React.ReactNode}) {
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  return mounted ? <>{children}</> : null;
}

/** StrictMode runs effects, cleans up and runs them again: the flight from `from` is stopped and started again, not lost. */
export const StartsFromStrict: Story = {
  ...StartsFrom,
  tags: ['!autodocs'],
  render: () => <React.StrictMode><MountedLater><FromDemo /></MountedLater></React.StrictMode>,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    /* Only the box's springs: the Button has its own, and the remounted view adds stops. */
    const springs = () => fromProbe.log.filter((entry) => entry === 'spring:96');
    await waitFor(() => expect(springs()).toEqual(['spring:96', 'spring:96']));
    await expect(fromProbe.log.at(-1)).toBe('spring:96'); // nothing stopped it after it started again
    await expect(boxX(canvas.getByTestId('motion-box'))).toBe(78); // each start moves half the way that is left
    (await canvas.findByText('Renders 0')).click();
    await canvas.findByText('Renders 1');
    await expect(springs()).toEqual(['spring:96', 'spring:96']);
  },
};

/** Reduced motion: a spatial value with `from` is at its target at once, on no spring. */
export const StartsFromReduced: Story = {
  ...StartsFrom,
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(boxX(within(canvasElement).getByTestId('motion-box'))).toBe(96));
    await expect(fromProbe.log).toEqual([]);
  },
};

function FlightDemo() {
  const {motion: tokens} = useTheme();
  const [on, setOn] = React.useState(false);
  const x = useMotionValue(on ? 160 : 0, {spring: tokens.spring.expressiveDefaultSpatial, kind: 'spatial'});
  return (
    <View style={{alignItems: 'flex-start', gap: 16}}>
      <Button onPress={() => setOn(true)}>Move</Button>
      <Animated.View testID="motion-box" style={{width: 24, height: 24, transform: [{translateX: x}]}} />
    </View>
  );
}
let turnOnReduced = () => {};
/** The preference turned on while the box travels: it goes straight to where it was heading, on no new spring. */
export const ReducedMidFlight: Story = {
  ...ignored,
  tags: ['!autodocs'],
  render: () => <FlightDemo />,
  beforeEach: () => {
    const real = window.matchMedia;
    const listeners = new Set<() => void>();
    const reduce = {
      matches: false,
      addEventListener: (_: string, f: () => void) => { listeners.add(f); },
      removeEventListener: (_: string, f: () => void) => { listeners.delete(f); },
    };
    window.matchMedia = ((q: string) => (q === REDUCED_QUERY ? reduce : real.call(window, q))) as typeof window.matchMedia;
    turnOnReduced = () => { reduce.matches = true; listeners.forEach((f) => f()); };
    return () => { window.matchMedia = real; };
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const probe = holdSprings();
    try {
      (await canvas.findByText('Move')).click();
      const box = canvas.getByTestId('motion-box');
      await waitFor(() => expect(boxX(box)).toBe(80));
      turnOnReduced();
      await waitFor(() => expect(boxX(box)).toBe(160));
      await expect(probe.springs).toHaveLength(1);
    } finally {
      probe.restore();
    }
  },
};
