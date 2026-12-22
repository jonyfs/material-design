import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {Animated, View, useWindowDimensions} from '../rn';
import {holdExit} from '../testing/holdExit';
import {Button} from './buttons/Button';
import {Dialog} from './collections/Dialog';
import {Snackbar} from './collections/Snackbar';
import {ThemedText} from './collections/StoryText';
import {Tooltip} from './collections/Tooltip';
import {BottomSheet} from './sheets/BottomSheet';
import {SideSheet} from './sheets/SideSheet';

const OVERLAYS = ['Dialog', 'BottomSheet', 'SideSheet', 'Snackbar', 'Tooltip'] as const;
type OverlayName = (typeof OVERLAYS)[number];

function Overlay({name, open, onDismiss}: {name: OverlayName; open: boolean; onDismiss: () => void}) {
  switch (name) {
    case 'Dialog': return <Dialog open={open} headline="Discard draft?" onDismiss={onDismiss}>Overlay content</Dialog>;
    case 'BottomSheet': return <BottomSheet open={open} accessibilityLabel="Share" onDismiss={onDismiss}><ThemedText>Overlay content</ThemedText></BottomSheet>;
    case 'SideSheet': return <SideSheet open={open} variant="modal" width={320} headline="Filters" onDismiss={onDismiss}><ThemedText>Overlay content</ThemedText></SideSheet>;
    case 'Snackbar': return <Snackbar open={open} onDismiss={onDismiss}>Overlay content</Snackbar>;
    case 'Tooltip': return <Tooltip open={open} onDismiss={onDismiss}>Overlay content</Tooltip>;
  }
}

/** One overlay and the button that toggles it. `overlay` picks which component runs on `useOverlayMotion`. */
function OverlayMotionDemo({overlay}: {overlay: OverlayName}) {
  const [open, setOpen] = React.useState(false);
  const {height} = useWindowDimensions();
  return (
    <View style={{position: 'relative', minHeight: height, alignItems: 'flex-start', gap: 16}}>
      <Button onPress={() => setOpen((o) => !o)}>Toggle overlay</Button>
      <Overlay key={overlay} name={overlay} open={open} onDismiss={() => setOpen(false)} />
    </View>
  );
}

/**
 * `useOverlayMotion` is the enter and exit of every overlay: decelerate in, accelerate out, on the theme's
 * durations. Under reduced motion (the Motion toolbar) the fade stays and the rise or slide is dropped.
 */
const meta = {
  title: 'Motion/useOverlayMotion',
  tags: ['autodocs'],
  component: OverlayMotionDemo,
  args: {overlay: 'Dialog'},
  argTypes: {overlay: {control: 'select', options: OVERLAYS}},
} satisfies Meta<typeof OverlayMotionDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

type Timing = {toValue: number; duration: number; easing?: (t: number) => number};

/** Records the config of every `Animated.timing` started, and still runs it. */
function recordTimings() {
  const animated = Animated as any;
  const original = animated.timing;
  const timings: Timing[] = [];
  animated.timing = (value: unknown, config: Timing) => { timings.push(config); return original(value, config); };
  return {timings, restore: () => { animated.timing = original; }};
}

/** The element `useOverlayMotion` animates, half way out: the nearest one above the content at opacity 0.5. */
function animatedSurface(content: HTMLElement) {
  let el: HTMLElement | null = content;
  while (el && getComputedStyle(el).opacity !== '0.5') el = el.parentElement;
  return el;
}
function offset(el: HTMLElement) {
  const {m41, m42} = new DOMMatrix(getComputedStyle(el).transform);
  return Math.abs(m41) + Math.abs(m42);
}

/** Opens the overlay, holds its exit half way, reads it, then lets the exit finish. */
async function halfWayOut(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  const toggle = await canvas.findByText('Toggle overlay');
  toggle.click();
  const content = await canvas.findByText('Overlay content');
  const hold = holdExit(Animated);
  try {
    toggle.click(); // a direct click: a modal scrim covers the button
    await waitFor(() => expect(hold.exits).toHaveLength(1));
    const surface = animatedSurface(content);
    await expect(surface).not.toBeNull();
    const read = {duration: hold.exits[0]!.duration, travel: offset(surface!), height: surface!.offsetHeight};
    hold.release();
    await waitFor(() => expect(canvas.queryByText('Overlay content')).toBeNull());
    return read;
  } finally {
    hold.release();
    hold.restore();
  }
}

/** Half of each overlay's travel, which is where the held exit parks it. A BottomSheet travels its own height. */
const HALF_TRAVEL: Record<OverlayName, (height: number) => number> = {
  Dialog: () => 12, BottomSheet: (height) => height / 2, SideSheet: () => 160, Snackbar: () => 8, Tooltip: () => 0,
};

const fullMotion = (overlay: OverlayName): Story => ({
  args: {overlay},
  beforeEach: () => {
    (globalThis as any).__mdReducedMotion = false;
    return () => { delete (globalThis as any).__mdReducedMotion; };
  },
  play: async ({canvasElement}) => {
    const {duration, travel, height} = await halfWayOut(canvasElement);
    await expect(duration).toBe(overlay === 'Tooltip' ? 100 : 200);
    await expect(travel).toBeCloseTo(HALF_TRAVEL[overlay](height), 1);
  },
});
const reducedMotion = (overlay: OverlayName): Story => ({
  args: {overlay},
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const {duration, travel} = await halfWayOut(canvasElement);
    await expect(duration).toBe(overlay === 'Tooltip' ? 100 : 200);
    await expect(travel).toBe(0);
  },
});

/* Control for the reduced stories: with motion allowed the same half-way reading does find travel. */
export const DialogExit = fullMotion('Dialog');
export const BottomSheetExit = fullMotion('BottomSheet');
export const SideSheetExit = fullMotion('SideSheet');
export const SnackbarExit = fullMotion('Snackbar');
export const TooltipExit = fullMotion('Tooltip');

/* Reduced motion: still fading at half way, in place, on the same duration, and unmounted when the fade ends. */
export const DialogExitReduced = reducedMotion('Dialog');
export const BottomSheetExitReduced = reducedMotion('BottomSheet');
export const SideSheetExitReduced = reducedMotion('SideSheet');
export const SnackbarExitReduced = reducedMotion('Snackbar');
export const TooltipExitReduced = reducedMotion('Tooltip');

/** Enter decelerates (most of the way there early), exit accelerates (hardly moved early). */
export const Curves: Story = {
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByText('Toggle overlay');
    const probe = recordTimings();
    try {
      toggle.click();
      await waitFor(() => expect(probe.timings).toHaveLength(1));
      toggle.click();
      await waitFor(() => expect(probe.timings).toHaveLength(2));
      const [enter, exit] = probe.timings as [Timing, Timing];
      await expect(enter).toMatchObject({toValue: 1, duration: 300});
      await expect(exit).toMatchObject({toValue: 0, duration: 200});
      await expect(enter.easing!(0.25)).toBeGreaterThan(0.6);
      await expect(exit.easing!(0.25)).toBeLessThan(0.15);
    } finally {
      probe.restore();
    }
  },
};

/** Reopening while the exit fade runs keeps the overlay: the interrupted exit must not unmount it. */
export const ReopenMidExitReduced: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByText('Toggle overlay');
    toggle.click();
    const content = await canvas.findByText('Overlay content');
    const hold = holdExit(Animated);
    try {
      toggle.click();
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      toggle.click();
      await waitFor(() => expect(animatedSurface(content)).toBeNull()); // back at full opacity
      await expect(content).toBeVisible();
    } finally {
      hold.restore();
    }
  },
};
