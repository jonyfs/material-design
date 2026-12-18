import React from 'react';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Slider} from './Slider';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {View} from '../../rn';
import {rtlDirOnly, rtlDirAndFlag} from '../../testing/rtlFrames';
import {pointAt, clickAt, dragAcross} from '../../testing/pointerAt';

const meta = {
  title: 'Forms/Slider',
  tags: ['autodocs'],
  component: Slider,
  args: {value: 40, min: 0, max: 100, step: 1, disabled: false, accessibilityLabel: 'Volume'},
  argTypes: {min: {control: 'number'}, max: {control: 'number'}, step: {control: 'number'}, disabled: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? 0);
    React.useEffect(() => setV(args.value ?? 0), [args.value]);
    return <Slider {...args} value={v} onValueChange={setV} />;
  },
} satisfies Meta<typeof Slider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stepped: Story = {args: {step: 10, value: 50}};
export const CustomRange: Story = {args: {min: -10, max: 10, value: 0}};

/* Disabled follows the M3 tones with no root opacity (#210): the active track and the handle are on-surface
   at 38% and the inactive track is on-surface at 12%, each faded once. */
const expectSliderTones = async (canvasElement: HTMLElement, root: HTMLElement, content: number, container: number) => {
  const t = await expectDisabledTones(root, {content, container});
  const on = toneOf(canvasElement, 'onSurface');
  for (const n of [...t.content, ...t.container]) await expect(getComputedStyle(n).backgroundColor).toBe(on);
};
export const Disabled: Story = {
  args: {disabled: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => expectSliderTones(canvasElement, await within(canvasElement).findByRole('slider'), 2, 1),
};
/** `valueText` is what a screen reader says instead of the bare number. */
export const WithSpokenValue: Story = {args: {value: 50, accessibilityLabel: 'Volume', valueText: 'Half volume'}};

/** Keyboard model: arrows step, Home/End jump, PageUp/PageDown take ten steps. */
export const KeyboardInteraction: Story = {
  args: {value: 40, min: 0, max: 100, step: 1},
  play: async ({canvasElement, step}) => {
    const slider = await within(canvasElement).findByRole('slider', {name: 'Volume'});
    slider.focus();
    await step('ArrowRight and ArrowUp add one step', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect(slider).toHaveAttribute('aria-valuenow', '41');
      await userEvent.keyboard('{ArrowUp}');
      await expect(slider).toHaveAttribute('aria-valuenow', '42');
    });
    await step('ArrowLeft and ArrowDown remove one step', async () => {
      await userEvent.keyboard('{ArrowLeft}{ArrowDown}');
      await expect(slider).toHaveAttribute('aria-valuenow', '40');
    });
    await step('PageUp and PageDown move ten steps', async () => {
      await userEvent.keyboard('{PageUp}');
      await expect(slider).toHaveAttribute('aria-valuenow', '50');
      await userEvent.keyboard('{PageDown}{PageDown}');
      await expect(slider).toHaveAttribute('aria-valuenow', '30');
    });
    await step('Home and End jump to the ends', async () => {
      await userEvent.keyboard('{End}');
      await expect(slider).toHaveAttribute('aria-valuenow', '100');
      await userEvent.keyboard('{Home}');
      await expect(slider).toHaveAttribute('aria-valuenow', '0');
    });
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The thumb reaches 48dp tall; the vertical reach is capped at 2dp each side so the track never overlaps the label above it, which holds it at 48dp at 200% text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('slider', {name: 'Volume'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('slider', {name: 'Volume'})), {height: 48, width: 48});
  },
};

/* The thumb is the last child of the slider; its left edge is where it visually sits. */
/* The thumb is laid out after the first measure; wait until it has left the track edge. */
const thumbSettled = (slider: HTMLElement, rtl: boolean) => waitFor(() => {
  const r = slider.getBoundingClientRect();
  /* Value 40: the thumb sits 40% along the track from its leading edge, which is the right edge when mirrored. */
  expect(Math.abs(thumbLeft(slider) + 2 - (r.left + r.width * (rtl ? 0.6 : 0.4)))).toBeLessThanOrEqual(12);
});
const thumbLeft = (slider: HTMLElement) => (slider.lastElementChild as HTMLElement).getBoundingClientRect().left;

/** LTR: ArrowRight raises the value and the thumb moves right; ArrowLeft lowers it and the thumb moves left. */
export const KeyboardLtrThumbFollowsArrows: Story = {
  args: {value: 40},
  play: async ({canvasElement}) => {
    const slider = await within(canvasElement).findByRole('slider', {name: 'Volume'});
    slider.focus();
    await thumbSettled(slider, false);
    const x0 = thumbLeft(slider);
    await userEvent.keyboard('{ArrowRight}');
    await expect(slider).toHaveAttribute('aria-valuenow', '41');
    await expect(thumbLeft(slider)).toBeGreaterThan(x0);
  },
};

const rtlThumbPlay: Story['play'] = async ({canvasElement}) => {
  const slider = await within(canvasElement).findByRole('slider', {name: 'Volume'});
  slider.focus();
  await thumbSettled(slider, true);
  const x0 = thumbLeft(slider);
  /* The track is mirrored, so "toward the end" is toward the left: ArrowLeft raises the value and the thumb goes left. */
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}');
  await expect(slider).toHaveAttribute('aria-valuenow', '45');
  await expect(thumbLeft(slider)).toBeLessThan(x0);
  await userEvent.keyboard('{ArrowRight}');
  await expect(slider).toHaveAttribute('aria-valuenow', '44');
};
/** A page with `dir="rtl"` and no React Native flag: the arrows follow the mirrored track (ArrowLeft raises the value). */
export const KeyboardRtlDirOnly: Story = {args: {value: 40}, decorators: [rtlDirOnly], play: rtlThumbPlay};
/** `dir="rtl"` with the flag on: same behaviour. */
export const KeyboardRtlDirAndFlag: Story = {args: {value: 40}, decorators: [rtlDirAndFlag], play: rtlThumbPlay};

const thumbCenter = (slider: HTMLElement) => { const r = (slider.lastElementChild as HTMLElement).getBoundingClientRect(); return r.left + r.width / 2; };
const valueOf = (slider: HTMLElement) => Number(slider.getAttribute('aria-valuenow'));
/** The value and the thumb must agree with the pointer: the thumb ends up under it, at the value the mirrored (or not) track says. */
const expectPointer = async (slider: HTMLElement, frac: number, expected: number) => {
  await waitFor(() => expect(Math.abs(valueOf(slider) - expected)).toBeLessThanOrEqual(3));
  await waitFor(() => expect(Math.abs(thumbCenter(slider) - pointAt(slider, frac).clientX)).toBeLessThanOrEqual(12));
};
const pointerPlay = (rtl: boolean): Story['play'] => async ({canvasElement}) => {
  const slider = await within(canvasElement).findByRole('slider', {name: 'Volume'});
  await thumbSettled(slider, rtl);
  /* Visual left is the low end in LTR and the high end on a mirrored track. */
  await clickAt(slider, 0.1);
  await expectPointer(slider, 0.1, rtl ? 90 : 10);
  await clickAt(slider, 0.9);
  await expectPointer(slider, 0.9, rtl ? 10 : 90);
  await dragAcross(slider, 0.5, 0.25);
  await expectPointer(slider, 0.25, rtl ? 75 : 25);
};
/** LTR: click and drag put the thumb under the pointer. */
export const PointerLtr: Story = {args: {value: 40}, play: pointerPlay(false)};
/** `dir="rtl"` without the React Native flag: the mirrored track maps the pointer the same way the keyboard moves it. */
export const PointerRtlDirOnly: Story = {args: {value: 40}, decorators: [rtlDirOnly], play: pointerPlay(true)};
/** `dir="rtl"` with the flag on. */
export const PointerRtlDirAndFlag: Story = {args: {value: 40}, decorators: [rtlDirAndFlag], play: pointerPlay(true)};
