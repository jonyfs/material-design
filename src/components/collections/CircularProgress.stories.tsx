import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {Animated, View} from 'react-native';
import {countAnimated, wait} from '../../testing/motionProbe';
import {expectNoPulse, expectSoftPulse} from '../../testing/pulseProbe';
import {REDUCED_PULSE_FLOOR} from '../pulseTokens.js';
import {CircularProgress} from './CircularProgress';

const meta = {
  title: 'Collections/CircularProgress',
  tags: ['autodocs'],
  component: CircularProgress,
  args: {value: 0.6, accessibilityLabel: 'Loading'},
  argTypes: {
    value: {control: {type: 'range', min: 0, max: 1, step: 0.05}},
    indeterminate: {control: 'boolean'},
    size: {control: 'number'},
    strokeWidth: {control: 'number'},
  },
} satisfies Meta<typeof CircularProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Indeterminate: Story = {args: {indeterminate: true}};
export const Large: Story = {args: {size: 96, strokeWidth: 8}};

let spy: ReturnType<typeof countAnimated>;
const spyLoop = () => { spy = countAnimated(Animated, ['loop']); return spy.restore; };

/* The Motion toolbar global forces the shared `useReducedMotion` on: no spin loop is ever started. The ring fades instead, so it still reads as working. */
export const ReducedMotion: Story = {
  args: {indeterminate: true},
  globals: {motion: 'reduced'},
  beforeEach: spyLoop,
  play: async ({canvasElement}) => {
    const bar = within(canvasElement).getByRole('progressbar', {name: 'Loading'});
    await expect(bar).toHaveAttribute('aria-busy', 'true');
    await wait(200);
    await expect(spy.calls.loop).toBe(0);
    await expectSoftPulse(bar, REDUCED_PULSE_FLOOR);
  },
};

/* Only an indeterminate indicator pulses: the determinate fallback holds still. */
export const ReducedDeterminateHoldsStill: Story = {
  args: {indeterminate: false, value: 0.25},
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    await expectNoPulse(within(canvasElement).getByRole('progressbar', {name: 'Loading'}));
  },
};

/* Control: under full motion the same spinner starts its loop. */
export const SpinsUnderFullMotion: Story = {
  args: {indeterminate: true},
  globals: {motion: 'full'},
  beforeEach: spyLoop,
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toHaveAttribute('aria-busy', 'true');
    await expect(spy.calls.loop).toBeGreaterThan(0);
    await expectNoPulse(within(canvasElement).getByRole('progressbar', {name: 'Loading'}));
  },
};

/* #232: the determinate arc (`renderArc`) is a progressbar carrying its value, not a bare View. */
export const DeterminateArc: Story = {
  args: {indeterminate: false, value: 0.6, accessibilityLabel: 'Upload', renderArc: ({size}) => <View style={{width: size, height: size}} />},
  play: async ({canvasElement}) => {
    const bar = within(canvasElement).getByRole('progressbar', {name: 'Upload'});
    await expect(bar).toHaveAttribute('aria-valuenow', '60');
    await expect(bar).toHaveAttribute('aria-valuemax', '100');
  },
};

/* #232: determinate without `renderArc` falls back to the spinner, and still reports the value. */
export const DeterminateFallbackKeepsValue: Story = {
  args: {indeterminate: false, value: 0.25},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toHaveAttribute('aria-valuenow', '25');
  },
};

/* #232: a spinner without `accessibilityLabel` is still named, not an anonymous "progress bar". */
export const UnlabelledSpinnerIsNamed: Story = {
  args: {indeterminate: true, accessibilityLabel: undefined},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toBeInTheDocument();
  },
};

/* #338: an empty label is no label. On the arc path the ring stays unannounced (no unnamed progressbar)... */
export const EmptyLabelArcIsUnannounced: Story = {
  args: {indeterminate: false, value: 0.6, accessibilityLabel: '', renderArc: ({size}) => <View style={{width: size, height: size}} />},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).queryByRole('progressbar')).toBeNull();
  },
};

/* ...and the spinner falls back to "Loading", as it does without one. */
export const EmptyLabelSpinnerIsNamed: Story = {
  args: {indeterminate: true, accessibilityLabel: ''},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toBeInTheDocument();
  },
};
