import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {sampleApart} from '../../testing/motionProbe';
import {expectNoPulse, expectSoftPulse} from '../../testing/pulseProbe';
import {REDUCED_PULSE_FLOOR} from '../pulseTokens.js';
import {LinearWavyProgress, CircularWavyProgress} from './LinearWavyProgress';
import {hydrate} from '../../testing/hydrate';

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

/* Reduced motion switched on while the wave is scrolling: it goes back to the flat start of the sweep, not to wherever it was. */
export const ReducedWhileScrolling: Story = {
  tags: ['!autodocs'],
  args: {value: 0.5},
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const host = globalThis as {__mdReducedMotion?: boolean};
    /* The wave starts at phase 0: its first point is on the middle line. */
    const startsFlat = () => /^M0\.0 8\.00/.test(waveOf(canvasElement));
    await waitFor(() => expect(startsFlat()).toBe(false));
    /* The next frame renders and reads the forced preference. */
    host.__mdReducedMotion = true;
    try {
      await waitFor(() => expect(startsFlat()).toBe(true));
      const [a, b] = await sampleApart(() => waveOf(canvasElement), 250);
      await expect(a).toBe(b);
      await expect(startsFlat()).toBe(true);
    } finally {
      delete host.__mdReducedMotion;
    }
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

/* #407: hydration renders with "full motion" first. The scroll that the first effects start must be stopped again, and
   the reduced pulse must reach the DOM (React leaves a mismatched server attribute as it was). */
export const HydratedUnderReducedMotion: Story = {
  tags: ['!autodocs'],
  play: async () => {
    for (const reduced of [false, true]) {
      const page = await hydrate(<LinearWavyProgress accessibilityLabel="Uploading" />, reduced);
      try {
        const bar = page.container.querySelector<HTMLElement>('[role="progressbar"]')!;
        if (reduced) await expectSoftPulse(bar, REDUCED_PULSE_FLOOR);
        else await expectNoPulse(bar);
        const [first, later] = await sampleApart(() => bar.querySelector('clipPath rect')!.getAttribute('x'));
        if (reduced) await expect(later).toBe(first);
        else await expect(later).not.toBe(first);
        await expect(page.errors).toEqual([]);
      } finally {
        page.unmount();
      }
    }
  },
};
