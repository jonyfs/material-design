import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {Animated} from 'react-native';
import {countAnimated, sampleApart, wait} from '../../testing/motionProbe';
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

let spy: ReturnType<typeof countAnimated>;
const spyLoop = () => { spy = countAnimated(Animated, ['loop']); return spy.restore; };
const parts = (canvas: HTMLElement) => {
  const track = within(canvas).getByRole('progressbar', {name: 'Uploading'});
  return {track, bar: track.firstElementChild as HTMLElement};
};

/* The Motion toolbar global forces the shared `useReducedMotion` on: no sweep. The bar is a centred segment at half opacity,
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
    await expect(getComputedStyle(bar).opacity).toBe('0.5');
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
