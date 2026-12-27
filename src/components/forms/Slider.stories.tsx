import React from 'react';
import {expectSliderTones} from '../../testing/expectDisabledTones';
import {withToneProbes} from '../../testing/ToneProbes';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {Slider} from './Slider';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {View} from '../../rn';
import {rtlDirOnly, rtlDirAndFlag} from '../../testing/rtlFrames';
import {pointAt, clickAt, dragAcross, pause} from '../../testing/pointerAt';
import {screenReaderAction} from '../../testing/screenReaderAction';
import {expectFocusRing} from '../../testing/expectStateLayer';
import {expectTrackGap, nearestSegment} from '../../testing/expectTrackGap';

const meta = {
  title: 'Forms/Slider',
  tags: ['autodocs'],
  component: Slider,
  /* Room for the value label, which is drawn above the control. */
  decorators: [(Story) => <View style={{paddingTop: 48}}><Story /></View>],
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

/** Disabled follows the M3 tones with no root opacity (#210): the active track and the handle at 38%, the inactive track at 12%. */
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

/** The screen-reader swipe up and down: the increment and decrement actions move one step and stop at the ends. */
export const ScreenReaderActions: Story = {
  args: {value: 90, step: 5},
  play: async ({canvas}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    screenReaderAction(slider, 'increment');
    await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '95'));
    screenReaderAction(slider, 'increment');
    await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '100'));
    screenReaderAction(slider, 'decrement');
    await waitFor(() => expect(slider).toHaveAttribute('aria-valuenow', '95'));
  },
};
/** A disabled slider offers no actions and is not a tab stop. */
export const ScreenReaderActionsDisabled: Story = {
  args: {disabled: true},
  play: async ({canvas}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    await expect(() => screenReaderAction(slider, 'increment')).toThrow();
    await expect(slider).not.toHaveAttribute('tabindex', '0');
  },
};

const labelOf = (slider: HTMLElement) => slider.querySelector<HTMLElement>('[data-slider-label]');
const padded = (Story: React.ComponentType) => <View style={{padding: 72}}><Story /></View>;
/** Keyboard focus narrows the handle to 2dp, draws the themed ring around it and shows the value in a label above it. Leaving hides all three. */
export const KeyboardFocus: Story = {
  args: {value: 40}, decorators: [padded],
  play: async ({canvas, userEvent: user}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    const handle = slider.lastElementChild as HTMLElement;
    await thumbSettled(slider, false);
    await expect(handle.offsetWidth).toBe(4);
    await user.tab();
    await expect(slider).toHaveFocus();
    await waitFor(() => expectFocusRing(slider));
    await expect(handle.offsetWidth).toBe(2);
    await waitFor(() => expect(labelOf(slider)).toHaveTextContent('40'));
    await user.keyboard('{ArrowRight}');
    await waitFor(() => expect(labelOf(slider)).toHaveTextContent('41'));
    await waitFor(() => {
      const [l, h] = [labelOf(slider)!.getBoundingClientRect(), handle.getBoundingClientRect()];
      expect(Math.abs(l.left + l.width / 2 - (h.left + h.width / 2))).toBeLessThanOrEqual(1);
      expect(Math.round(h.top - l.bottom)).toBe(12);
    });
    slider.blur();
    await waitFor(() => expect(labelOf(slider)).toBeNull());
    await expect(handle.offsetWidth).toBe(4);
  },
};
/** The label shows while the handle is pressed and goes on release, although a mouse click leaves focus on the slider. */
export const ValueLabelWhilePressed: Story = {
  args: {value: 40, formatValue: (n: number) => `${n}%`}, decorators: [padded],
  play: async ({canvas, userEvent: user}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    await thumbSettled(slider, false);
    await user.pointer({keys: '[MouseLeft>]', target: slider, coords: pointAt(slider, 0.5)});
    await waitFor(() => expect(labelOf(slider)).toHaveTextContent(/^(49|50|51)%$/));
    await user.pointer({keys: '[/MouseLeft]', target: slider, coords: pointAt(slider, 0.5)});
    await waitFor(() => expect(labelOf(slider)).toBeNull());
    await expect(slider).toHaveFocus();
    await expect(slider.querySelector('[data-focus-ring]')).toBeNull();
  },
};
/** At the ends the label stays inside the track, so it never widens the page. */
export const ValueLabelAtTheEnd: Story = {
  args: {value: 100, valueText: 'Maximum volume'}, decorators: [padded],
  play: async ({canvas, userEvent: user}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    await pause(100);
    await user.tab();
    await waitFor(() => expect(labelOf(slider)).toHaveTextContent('Maximum volume'));
    await waitFor(() => expect(Math.abs(labelOf(slider)!.getBoundingClientRect().right - slider.getBoundingClientRect().right)).toBeLessThanOrEqual(1));
  },
};

/** At both ends, right to left and at 200% text the label is whole: inside the track, on the page, and not cut. */
const expectWholeLabel: Story['play'] = async ({canvas, userEvent: user}) => {
  const slider = await canvas.findByRole('slider', {name: 'Volume'});
  await pause(100);
  await user.tab();
  for (const [key, text] of [['{Home}', '0 minutes'], ['{End}', '100 minutes']] as const) {
    await user.keyboard(key);
    await waitFor(() => expect(labelOf(slider)).toHaveTextContent(text));
    await waitFor(() => {
      const label = labelOf(slider)!, words = label.firstElementChild!;
      const [l, s] = [label.getBoundingClientRect(), slider.getBoundingClientRect()];
      expect(l.left).toBeGreaterThanOrEqual(s.left - 1);
      expect(l.right).toBeLessThanOrEqual(s.right + 1);
      expect(l.top).toBeGreaterThanOrEqual(0);
      expect(words.scrollWidth, 'the text is not cut').toBeLessThanOrEqual(words.clientWidth);
    });
  }
};
const minutes = {value: 40, formatValue: (n: number) => `${n} minutes`};
export const ValueLabelWhole: Story = {args: minutes, decorators: [padded], play: expectWholeLabel};
export const ValueLabelWholeRtl: Story = {args: minutes, decorators: [padded], globals: {direction: 'rtl'}, play: expectWholeLabel};
export const ValueLabelWholeLargeText: Story = {args: minutes, decorators: [padded], globals: {textScale: '2'}, play: expectWholeLabel};

const drawn = fn((n: number) => `${n}`);
/** A drag renders the slider once for each new value, and once each for the press and the release: the label adds none. */
export const DragRendersOncePerValue: Story = {
  args: {value: 40, formatValue: drawn},
  play: async ({canvas}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    await thumbSettled(slider, false);
    drawn.mockClear();
    await dragAcross(slider, 0.1, 0.9);
    await waitFor(() => expect(labelOf(slider)).toBeNull());
    await expect(slider).toHaveAttribute('aria-valuenow', '90');
    const values = new Set(drawn.mock.calls.map(([n]) => n)).size;
    await expect(values).toBeGreaterThanOrEqual(3);
    await expect(drawn.mock.calls.length).toBeLessThanOrEqual(values + 2);
  },
};

/** M3 leaves 6dp between the handle and the track, so the keyboard ring lies on the page, not across the active track. */
export const TrackGap: Story = {
  args: {value: 40}, decorators: [padded],
  play: async ({canvas, userEvent: user}) => {
    const slider = await canvas.findByRole('slider', {name: 'Volume'});
    const handle = slider.lastElementChild as HTMLElement;
    await thumbSettled(slider, false);
    await user.tab();
    await waitFor(async () => {
      const segments = await expectTrackGap(slider, handle);
      await expect(segments).toHaveLength(2);
      await expect(Math.round(nearestSegment(handle, segments))).toBe(6);
    });
  },
};

/* At each end one side has no room left and is not drawn; the other keeps its gap. */
const gapAtTheEnds: Story['play'] = async ({canvas, userEvent: user}) => {
  const slider = await canvas.findByRole('slider', {name: 'Volume'});
  const handle = slider.lastElementChild as HTMLElement;
  await user.tab();
  for (const [key, value] of [['{Home}', '0'], ['{End}', '100']] as const) {
    await user.keyboard(key);
    await waitFor(async () => {
      await expect(slider).toHaveAttribute('aria-valuenow', value);
      await expect(await expectTrackGap(slider, handle)).toHaveLength(1);
    });
  }
};
const Held = (args: React.ComponentProps<typeof Slider>) => {
  const [value, setValue] = React.useState(args.value);
  return <Slider {...args} value={value} onValueChange={setValue} />;
};
export const TrackGapAtTheEnds: Story = {args: {value: 40}, decorators: [padded], render: (args) => <Held {...args} />, play: gapAtTheEnds};
export const TrackGapRtl: Story = {args: {value: 40}, decorators: [padded, rtlDirAndFlag], render: (args) => <Held {...args} />, play: gapAtTheEnds};
