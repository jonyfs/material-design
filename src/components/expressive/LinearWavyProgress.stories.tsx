import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {sampleApart} from '../../testing/motionProbe';
import {expectNoPulse, expectSoftPulse} from '../../testing/pulseProbe';
import {REDUCED_PULSE_FLOOR} from '../pulseTokens.js';
import {LinearWavyProgress, CircularWavyProgress} from './LinearWavyProgress';

const meta = {
  title: 'Expressive/LinearWavyProgress',
  tags: ['autodocs'],
  component: LinearWavyProgress,
  args: {value: 0.6, amplitude: 4, wavelength: 40, thickness: 4, width: 280},
  argTypes: {
    value: {control: {type: 'range', min: 0, max: 1, step: 0.01}},
    amplitude: {control: {type: 'range', min: 0, max: 10, step: 1}},
    wavelength: {control: {type: 'range', min: 10, max: 120, step: 2}},
    thickness: {control: {type: 'range', min: 2, max: 12, step: 1}},
    width: {control: {type: 'range', min: 80, max: 600, step: 10}},
  },
} satisfies Meta<typeof LinearWavyProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Indeterminate: Story = {args: {value: undefined}};
export const Flat: Story = {args: {amplitude: 0}};
export const Thick: Story = {args: {thickness: 8, amplitude: 6}};
export const Circular: Story = {render: () => <CircularWavyProgress value={0.6} />};
export const CircularIndeterminate: Story = {render: () => <CircularWavyProgress />};

const waveOf = (canvas: HTMLElement) => Array.from(canvas.querySelectorAll('svg path')).map((p) => p.getAttribute('d')).join('|');

/* The Motion toolbar global forces the shared `useReducedMotion` on: the wave holds still instead of scrolling. */
export const ReducedMotion: Story = {
  args: {value: undefined},
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const [a, b] = await sampleApart(() => waveOf(canvasElement), 250);
    await expect(a).not.toBe('');
    await expect(a).toBe(b);
    /* The active segment sits inside the track, where it can be seen. */
    const clip = canvasElement.querySelector('clipPath rect')!;
    const x = Number(clip.getAttribute('x')), w = Number(clip.getAttribute('width'));
    await expect(x).toBeGreaterThan(0);
    await expect(x + w).toBeLessThan(280);
    await expectSoftPulse(canvasElement.querySelector('[role="progressbar"]')!, REDUCED_PULSE_FLOOR);
  },
};

export const ReducedCircular: Story = {
  render: () => <CircularWavyProgress />,
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    await expectSoftPulse(canvasElement.querySelector('[role="progressbar"]')!, REDUCED_PULSE_FLOOR);
  },
};

export const ReducedDeterminateHoldsStill: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    await expectNoPulse(canvasElement.querySelector('[role="progressbar"]')!);
  },
};

/* Control: under full motion the wave scrolls, so the path differs 250 ms later. */
export const ScrollsUnderFullMotion: Story = {
  args: {value: undefined},
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const [a, b] = await sampleApart(() => waveOf(canvasElement), 250);
    await expect(a).not.toBe(b);
    /* The fade belongs to reduced motion only. */
    await expectNoPulse(canvasElement.querySelector('[role="progressbar"]')!);
  },
};
