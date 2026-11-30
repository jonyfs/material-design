import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {Platform} from '../../rn';
import {Switch} from './Switch';

const meta = {
  title: 'Forms/Switch',
  component: Switch,
  args: {value: false, disabled: false, icons: false, accessibilityLabel: 'Notifications'},
  argTypes: {value: {control: 'boolean'}, disabled: {control: 'boolean'}, icons: {control: 'boolean'}, rtl: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(!!args.value);
    React.useEffect(() => setV(!!args.value), [args.value]);
    return <Switch {...args} value={v} onValueChange={setV} />;
  },
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const On: Story = {args: {value: true}};
export const WithIcons: Story = {args: {icons: true, value: true}};
export const DisabledOff: Story = {args: {disabled: true}};
export const DisabledOn: Story = {args: {disabled: true, value: true}};

/** The accessible role, name and checked state are exposed to the DOM, not only to native. */
export const Labelled: Story = {args: {accessibilityLabel: 'Email notifications', value: true}};

/** Mirrored: on is the left end. The thumb moves once, with no bounce, in either direction. */
export const Rtl: Story = {args: {rtl: true, value: true}};

/** Keyboard Space and pointer click both flip the switch. */
export const ToggleInteraction: Story = {
  args: {accessibilityLabel: 'Notifications', value: false},
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const sw = await canvas.findByRole('switch', {name: 'Notifications'});
    await step('starts off', async () => {
      await expect(sw).toHaveAttribute('aria-checked', 'false');
    });
    await step('pointer click turns it on', async () => {
      await userEvent.click(sw);
      await expect(sw).toHaveAttribute('aria-checked', 'true');
    });
    await step('Space turns it off', async () => {
      sw.focus();
      await userEvent.keyboard(' ');
      await expect(sw).toHaveAttribute('aria-checked', 'false');
    });
    await step('Tab reaches it', async () => {
      sw.blur();
      await userEvent.tab();
      await expect(sw).toHaveFocus();
    });
  },
};

/** Thumb left edge relative to the track, sampled once per animation frame for `ms`. */
async function sampleThumb(sw: HTMLElement, ms: number, taps: number[] = [0]) {
  const track = sw.firstElementChild as HTMLElement;
  const thumb = track.firstElementChild as HTMLElement;
  const read = () => thumb.getBoundingClientRect().left - track.getBoundingClientRect().left;
  const samples: number[] = [read()];
  const t0 = performance.now();
  taps.forEach((at) => setTimeout(() => sw.click(), at));
  await new Promise<void>((done) => {
    const f = () => {
      samples.push(read());      performance.now() - t0 < ms ? requestAnimationFrame(f) : done();
    };
    f();
  });
  return samples;
}

const OFF_X = 8;
const ON_X = 22;
const TOL = 0.5;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The thumb makes one monotonic move with no bounce, however often it is tapped. */
export const MotionIsMonotonic: Story = {
  args: {accessibilityLabel: 'Notifications', value: false},
  // Motion is on whatever the machine's reduced-motion setting says, so the animation is what is measured.
  beforeEach: () => {
    (globalThis as any).__mdReducedMotion = false;
    return () => {
      delete (globalThis as any).__mdReducedMotion;
    };
  },
  play: async ({canvasElement, step}) => {
    const sw = await within(canvasElement).findByRole('switch', {name: 'Notifications'});
    await wait(300);
    // react-native-web swaps Animated for an instant mock when NODE_ENV is "test", which is the case under
    // `pnpm test-storybook`. The motion steps therefore run in Storybook itself (the Interactions panel and
    // the iframe), where the real animation is measured; the Space step runs everywhere.
    const animated = !(Platform as any).isTesting;
    await step('off to on: monotonic, no overshoot, ends on target', async () => {
      if (!animated) return;
      const xs = await sampleThumb(sw, 600);
      for (let i = 1; i < xs.length; i++) await expect(xs[i]).toBeGreaterThanOrEqual(xs[i - 1] - 0.05);
      await expect(Math.max(...xs)).toBeLessThanOrEqual(ON_X + TOL);
      await expect(Math.abs(xs[xs.length - 1] - ON_X)).toBeLessThan(0.05);
    });
    await step('on to off: monotonic, no undershoot, ends on target', async () => {
      if (!animated) return;
      const xs = await sampleThumb(sw, 600);
      for (let i = 1; i < xs.length; i++) await expect(xs[i]).toBeLessThanOrEqual(xs[i - 1] + 0.05);
      await expect(Math.min(...xs)).toBeGreaterThanOrEqual(OFF_X - TOL);
      await expect(Math.abs(xs[xs.length - 1] - OFF_X)).toBeLessThan(0.05);
    });
    await step('three quick taps: stays inside the track and ends on the latest target', async () => {
      if (!animated) {
        await userEvent.click(sw);
        return;
      }
      const xs = await sampleThumb(sw, 700, [0, 50, 100]);
      await expect(Math.min(...xs)).toBeGreaterThanOrEqual(OFF_X - TOL);
      await expect(Math.max(...xs)).toBeLessThanOrEqual(ON_X + TOL);
      await expect(sw).toHaveAttribute('aria-checked', 'true');
      await expect(Math.abs(xs[xs.length - 1] - ON_X)).toBeLessThan(0.05);
    });
    await step('Space toggles exactly once', async () => {
      sw.focus();
      await userEvent.keyboard(' ');
      await expect(sw).toHaveAttribute('aria-checked', 'false');
    });
  },
};

/** Under reduced motion the thumb jumps in one step: no intermediate positions. */
export const ReducedMotionIsInstant: Story = {
  args: {accessibilityLabel: 'Notifications', value: false},
  beforeEach: () => {
    (globalThis as any).__mdReducedMotion = true;
    return () => {
      delete (globalThis as any).__mdReducedMotion;
    };
  },
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch', {name: 'Notifications'});
    await wait(300);
    const xs = await sampleThumb(sw, 300);
    await expect(xs.filter((x) => x > OFF_X + 0.5 && x < ON_X - 0.5).length).toBe(0);
    await expect(Math.abs(xs[xs.length - 1] - ON_X)).toBeLessThan(0.05);
  },
};

/** Mirrored: off is the right end and on the left, measured from the track's right edge. */
export const RtlMirrors: Story = {
  args: {accessibilityLabel: 'Notifications', value: false, rtl: true},
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch', {name: 'Notifications'});
    await wait(300);
    const track = sw.firstElementChild as HTMLElement;
    const thumb = track.firstElementChild as HTMLElement;
    const edge = () => Math.round(track.getBoundingClientRect().right - thumb.getBoundingClientRect().right);
    await expect(edge()).toBe(OFF_X);
    await userEvent.click(sw);
    await wait(600);
    await expect(edge()).toBe(ON_X);
  },
};
