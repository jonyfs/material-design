import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {Animated} from '../../rn';
import {countAnimated, sampleApart, wait} from '../../testing/motionProbe';
import {expectSoftPulse} from '../../testing/pulseProbe';
import {REDUCED_PULSE_FLOOR} from './linearProgressTokens.js';
import {LinearProgress} from './LinearProgress';

const meta = {
  title: 'Collections/LinearProgress',
  tags: ['autodocs'],
  component: LinearProgress,
  args: {value: 0.6, accessibilityLabel: 'Uploading'},
  argTypes: {
    value: {control: {type: 'range', min: 0, max: 1, step: 0.05}},
    indeterminate: {control: 'boolean'},
  },
} satisfies Meta<typeof LinearProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Indeterminate: Story = {args: {indeterminate: true}};
export const Complete: Story = {args: {value: 1}};

/* #232: a bar without `accessibilityLabel` is still named, not an anonymous "progress bar". */
export const UnlabelledIsNamed: Story = {
  args: {accessibilityLabel: undefined},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toHaveAttribute('aria-valuenow', '60');
  },
};

let spy: ReturnType<typeof countAnimated>;
const spyLoop = () => { spy = countAnimated(Animated, ['loop']); return spy.restore; };
const parts = (canvas: HTMLElement) => {
  const track = within(canvas).getByRole('progressbar', {name: 'Uploading'});
  return {track, bar: track.firstElementChild as HTMLElement};
};

/* The Motion toolbar global forces the shared `useReducedMotion` on: no sweep. The bar is a centred segment that fades and never drops under 3:1 against the track,
   not a bar parked at the left edge, so indeterminate loading never looks partly done. */
export const ReducedMotion: Story = {
  args: {indeterminate: true},
  globals: {motion: 'reduced'},
  beforeEach: spyLoop,
  play: async ({canvasElement}) => {
    const {track, bar} = parts(canvasElement);
    await expect(track).toHaveAttribute('aria-busy', 'true');
    const t = track.getBoundingClientRect();
    const [a, b] = await sampleApart(() => bar.getBoundingClientRect().left);
    await expect(a).toBe(b);
    await expect(spy.calls.loop).toBe(0);
    const r = bar.getBoundingClientRect();
    await expect(Math.abs((r.left - t.left) - (t.right - r.right))).toBeLessThan(1.5);
    await expect(r.width).toBeLessThan(t.width * 0.6);
    await expectSoftPulse(bar, REDUCED_PULSE_FLOOR);
  },
};

/* Control: under full motion the same bar starts its sweep loop and is the full-opacity moving bar, not the static segment. */
export const SweepsUnderFullMotion: Story = {
  args: {indeterminate: true},
  globals: {motion: 'full'},
  beforeEach: spyLoop,
  play: async ({canvasElement}) => {
    const {track, bar} = parts(canvasElement);
    await expect(track).toHaveAttribute('aria-busy', 'true');
    await expect(spy.calls.loop).toBeGreaterThan(0);
    await expect(getComputedStyle(bar).opacity).toBe('1');
  },
};

/**
 * Control for the probe itself: a story that proves "no animation under reduced motion" is only as good as
 * what `countAnimated` can see. These three loops (an `Animated.timing`, an `Animated.loop`, a hand-rolled
 * `requestAnimationFrame` loop) must each show up in its counts, or a component using one would pass a
 * reduced-motion story it should fail.
 */
export const ProbeSeesTimingAndFrameLoops: Story = {
  play: async () => {
    const probe = countAnimated(Animated);
    try {
      const v = new Animated.Value(0);
      Animated.timing(v, {toValue: 1, duration: 10, useNativeDriver: false}).start();
      Animated.loop(Animated.timing(v, {toValue: 0, duration: 10, useNativeDriver: false})).start();
      let frames = 0;
      const tick = () => { if (++frames < 3) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
      await wait(100);
      await expect(probe.calls.timing).toBeGreaterThanOrEqual(2);
      await expect(probe.calls.loop).toBe(1);
      await expect(probe.calls.requestAnimationFrame).toBeGreaterThanOrEqual(3);
    } finally {
      probe.restore();
    }
  },
};
