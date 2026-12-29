import React from 'react';
import {expectSliderTones} from '../../testing/expectDisabledTones';
import {withToneProbes} from '../../testing/ToneProbes';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {RangeSlider} from './RangeSlider';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {View} from '../../rn';
import {rtlDirOnly, rtlDirAndFlag} from '../../testing/rtlFrames';
import {pointAt, clickAt, dragAcross, pause} from '../../testing/pointerAt';
import {screenReaderAction} from '../../testing/screenReaderAction';
import {FALLBACK_THEME} from '../../theme/ThemeContext';
import {contrastRatio} from '../stateLayer-core.js';
import {expectTrackGap} from '../../testing/expectTrackGap';
import {Platform} from '../../rn';
import {hitSlopOf} from '../../testing/expectDeviceSlop';

const meta = {
  title: 'Forms/RangeSlider',
  tags: ['autodocs'],
  component: RangeSlider,
  args: {value: [20, 80], min: 0, max: 100, step: 1, minGap: 0},
  argTypes: {
    min: {control: 'number'},
    max: {control: 'number'},
    step: {control: 'number'},
    minGap: {control: 'number'},
    disabled: {control: 'boolean'},
  },
  render: (args) => {
    const [v, setV] = React.useState<[number, number]>(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <RangeSlider {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof RangeSlider>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Stepped: Story = {args: {step: 10, value: [30, 70]}};
export const MinimumGap: Story = {args: {minGap: 20, value: [40, 60]}};
export const PriceRange: Story = {
  args: {min: 0, max: 500, step: 5, value: [100, 300], format: (n: number) => '$' + n, labels: ['Min price', 'Max price']},
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The 20dp thumbs are dragged through the 44dp track, so the track is the target (measured on it): it reaches 48dp tall; the vertical reach is capped at 2dp each side, which holds it at 48dp at 200% text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findAllByRole('slider'))[0].parentElement, {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findAllByRole('slider'))[0].parentElement, {height: 48, width: 48});
  },
};

/** Web: each thumb is a slider with aria-valuemin, aria-valuemax and aria-valuenow. */
export const AriaSlider: Story = {
  play: async ({canvasElement}) => {
    const s = await within(canvasElement).findAllByRole('slider');
    await expect(s).toHaveLength(2);
    await expect(s[0]).toHaveAttribute('aria-valuemin', '0');
    await expect(s[0]).toHaveAttribute('aria-valuemax', '80');
    await expect(s[0]).toHaveAttribute('aria-valuenow', '20');
    await expect(s[1]).toHaveAttribute('aria-valuemin', '20');
    await expect(s[1]).toHaveAttribute('aria-valuemax', '100');
    await expect(s[1]).toHaveAttribute('aria-valuenow', '80');
  },
};
/** Web: with a minimum gap each thumb's range stops at the other thumb plus the gap, so the exposed bounds are reachable values. */
export const AriaBoundsWithGap: Story = {
  args: {minGap: 20, value: [40, 60]},
  play: async ({canvasElement}) => {
    const s = await within(canvasElement).findAllByRole('slider');
    await expect(s[0]).toHaveAttribute('aria-valuemin', '0');
    await expect(s[0]).toHaveAttribute('aria-valuemax', '40');
    await expect(s[1]).toHaveAttribute('aria-valuemin', '60');
    await expect(s[1]).toHaveAttribute('aria-valuemax', '100');
  },
};
/** Web: a disabled range slider says so and is out of the tab order. */
export const AriaDisabled: Story = {
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const s = await within(canvasElement).findAllByRole('slider');
    await expect(s[0]).toHaveAttribute('aria-disabled', 'true');
    await expect(s[0]).toHaveAttribute('tabindex', '-1');
  },
};


/** Two thumbs and the active rail at 38%; the inactive rail either side of the range at 12%. */
export const Disabled: Story = {
  args: {disabled: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const s = await within(canvasElement).findAllByRole('slider');
    await expectSliderTones(canvasElement, s[0].parentElement as HTMLElement, 3, 2);
  },
};

const rtlRangePlay: Story['play'] = async ({canvasElement}) => {
  const thumbs = await within(canvasElement).findAllByRole('slider');
  const first = thumbs[0] as HTMLElement;
  first.focus();
  const x0 = first.getBoundingClientRect().left;
  /* Mirrored track: ArrowLeft raises the value, and the thumb moves left. */
  await userEvent.keyboard('{ArrowLeft}');
  await expect(first).toHaveAttribute('aria-valuenow', '21');
  await expect(first.getBoundingClientRect().left).toBeLessThan(x0);
  await userEvent.keyboard('{ArrowRight}');
  await expect(first).toHaveAttribute('aria-valuenow', '20');
};
/** `dir="rtl"` without the React Native flag: the arrows follow the mirrored track. */
export const KeyboardRtlDirOnly: Story = {decorators: [rtlDirOnly], play: rtlRangePlay};
/** `dir="rtl"` with the flag on: same behaviour. */
export const KeyboardRtlDirAndFlag: Story = {decorators: [rtlDirAndFlag], play: rtlRangePlay};
/** LTR: ArrowRight raises the value and moves the thumb right. */
export const KeyboardLtr: Story = {
  play: async ({canvasElement}) => {
    const first = (await within(canvasElement).findAllByRole('slider'))[0] as HTMLElement;
    first.focus();
    const x0 = first.getBoundingClientRect().left;
    await userEvent.keyboard('{ArrowRight}');
    await expect(first).toHaveAttribute('aria-valuenow', '21');
    await expect(first.getBoundingClientRect().left).toBeGreaterThan(x0);
  },
};

const nowOf = (thumb: HTMLElement) => Number(thumb.getAttribute('aria-valuenow'));
const centerOf = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; };
/** The thumb at `index` must hold `expected` and sit under the pointer, within a thumb's width. */
const expectThumb = async (thumbs: HTMLElement[], index: 0 | 1, track: HTMLElement, frac: number, expected: number) => {
  const thumb = thumbs[index] as HTMLElement;
  await waitFor(() => expect(Math.abs(nowOf(thumb) - expected)).toBeLessThanOrEqual(3));
  await waitFor(() => expect(Math.abs(centerOf(thumb) - pointAt(track, frac).clientX)).toBeLessThanOrEqual(12));
};
const rangePointerPlay = (rtl: boolean): Story['play'] => async ({canvasElement}) => {
  const thumbs = await within(canvasElement).findAllByRole('slider');
  const track = (thumbs[0] as HTMLElement).parentElement as HTMLElement;
  /* The track measures its width in a layout pass; a press before it maps to nothing. */
  await pause(200);
  /* [20, 80]. In RTL the HIGH thumb sits at the visual left (20%), the LOW one at the visual right (80%): the nearest thumb by sight is the one grabbed. */
  await clickAt(track, 0.1);
  await expectThumb(thumbs, rtl ? 1 : 0, track, 0.1, rtl ? 90 : 10);
  await expect(nowOf(thumbs[rtl ? 0 : 1] as HTMLElement)).toBe(rtl ? 20 : 80);
  await clickAt(track, 0.9);
  await expectThumb(thumbs, rtl ? 0 : 1, track, 0.9, rtl ? 10 : 90);
  /* Drag the thumb that now sits nearest the visual left further left. */
  await dragAcross(track, 0.1, 0.05);
  await expectThumb(thumbs, rtl ? 1 : 0, track, 0.05, rtl ? 95 : 5);
};
/** LTR: the nearer thumb follows a click and a drag, and ends under the pointer. */
export const PointerLtr: Story = {play: rangePointerPlay(false)};
/** `dir="rtl"` without the flag: pointer, keyboard and thumbs agree on the mirrored track. */
export const PointerRtlDirOnly: Story = {decorators: [rtlDirOnly], play: rangePointerPlay(true)};
/** `dir="rtl"` with the flag on. */
export const PointerRtlDirAndFlag: Story = {decorators: [rtlDirAndFlag], play: rangePointerPlay(true)};

/** The screen-reader swipe up and down moves each thumb on its own, and a thumb stops at the other one minus the gap. */
export const ScreenReaderActions: Story = {
  args: {value: [40, 60], step: 5, minGap: 15},
  play: async ({canvas}) => {
    const [low, high] = (await canvas.findAllByRole('slider')) as [HTMLElement, HTMLElement];
    screenReaderAction(low, 'increment');
    await waitFor(() => expect(low).toHaveAttribute('aria-valuenow', '45'));
    screenReaderAction(low, 'increment');
    await pause(50);
    await expect(low).toHaveAttribute('aria-valuenow', '45');
    screenReaderAction(high, 'increment');
    await waitFor(() => expect(high).toHaveAttribute('aria-valuenow', '65'));
    screenReaderAction(low, 'decrement');
    await waitFor(() => expect(low).toHaveAttribute('aria-valuenow', '40'));
    await expect(high).toHaveAttribute('aria-valuenow', '65');
  },
};

/* Not `expectFocusRing`: it also samples 1.5px outside the ring, which is where the rail begins again, 1px clear of the ring.
   `TrackGap` holds the rail out from under the ring; here the ring is read against the page's surface. */
const expectThumbRing = (thumb: HTMLElement) => {
  const ring = thumb.querySelector<HTMLElement>('[data-focus-ring]');
  expect(ring).not.toBeNull();
  expect(ring!.dataset.focusRing).toBe('outer-visible');
  const [r, t] = [ring!.getBoundingClientRect(), thumb.getBoundingClientRect()];
  expect(Math.round(t.top - r.top)).toBe(5);
  expect(Math.round(r.width - t.width)).toBe(10);
  expect(contrastRatio(getComputedStyle(ring!).borderTopColor, FALLBACK_THEME.colors.surface)).toBeGreaterThanOrEqual(3);
  expect(getComputedStyle(thumb).outlineStyle).toBe('none');
};
/** Keyboard focus draws the themed ring around the focused thumb only. */
export const KeyboardFocus: Story = {
  decorators: [atScale(1)],
  play: async ({canvas, userEvent: user}) => {
    const [low, high] = (await canvas.findAllByRole('slider')) as [HTMLElement, HTMLElement];
    await user.tab();
    await expect(low).toHaveFocus();
    await waitFor(() => expectThumbRing(low));
    await expect(high.querySelector('[data-focus-ring]')).toBeNull();
    await user.tab();
    await waitFor(() => expectThumbRing(high));
    await expect(low.querySelector('[data-focus-ring]')).toBeNull();
  },
};

const labelsIn = (thumb: HTMLElement) => [...thumb.parentElement!.querySelectorAll<HTMLElement>('[data-slider-label]')];
/** The one label on show reads `text` and sits 12dp above `thumb`, centred on it. */
const expectLabelOn = (thumb: HTMLElement, text: string) => waitFor(() => {
  const all = labelsIn(thumb);
  expect(all).toHaveLength(1);
  expect(all[0]).toHaveTextContent(text);
  const [l, t] = [all[0]!.getBoundingClientRect(), thumb.getBoundingClientRect()];
  expect(Math.abs(l.left + l.width / 2 - (t.left + t.width / 2))).toBeLessThanOrEqual(1);
  expect(Math.round(t.top - l.bottom)).toBe(12);
});
/** The tint of a pressed thumb: the fill of a part-opaque layer drawn in it, or null. */
const tintOf = (thumb: HTMLElement) => {
  for (const el of thumb.querySelectorAll<HTMLElement>('div')) {
    const {opacity, backgroundColor} = getComputedStyle(el);
    if (Number(opacity) > 0 && Number(opacity) < 1 && backgroundColor !== getComputedStyle(thumb).backgroundColor) return backgroundColor;
  }
  return null;
};
const padded = (Frame: React.ComponentType) => <View style={{padding: 72}}><Frame /></View>;

/** Keyboard focus shows the focused thumb's value in a label above it, as Slider does. Leaving hides it. */
export const ValueLabelOnKeyboardFocus: Story = {
  decorators: [padded],
  play: async ({canvas, userEvent: user}) => {
    const [low, high] = (await canvas.findAllByRole('slider')) as [HTMLElement, HTMLElement];
    await pause(200);
    await expect(labelsIn(low)).toHaveLength(0);
    await user.tab();
    await expectLabelOn(low, '20');
    await user.keyboard('{ArrowRight}');
    await expectLabelOn(low, '21');
    await user.tab();
    await expectLabelOn(high, '80');
    high.blur();
    await waitFor(() => expect(labelsIn(high)).toHaveLength(0));
  },
};
/** A press tints the grabbed thumb and shows its formatted value; the release removes both, although a click leaves focus on the thumb. */
export const ValueLabelWhilePressed: Story = {
  args: {value: [30, 70], format: (n: number) => `${n}%`},
  decorators: [padded],
  play: async ({canvas, userEvent: user}) => {
    const [low, high] = (await canvas.findAllByRole('slider')) as [HTMLElement, HTMLElement];
    await pause(200);
    for (const [thumb, other, text] of [[low, high, '30%'], [high, low, '70%']] as const) {
      await user.pointer({keys: '[MouseLeft>]', target: thumb, coords: pointAt(thumb, 0.5)});
      await expectLabelOn(thumb, text);
      await waitFor(() => expect(tintOf(thumb)).not.toBeNull());
      await expect(tintOf(other)).toBeNull();
      await user.pointer({keys: '[/MouseLeft]', target: thumb, coords: pointAt(thumb, 0.5)});
      await waitFor(() => expect(labelsIn(thumb)).toHaveLength(0));
      await expect(tintOf(thumb)).toBeNull();
    }
  },
};
/** With one thumb keyboard-focused, a press on the other leaves one label: the pressed thumb's. */
export const ValueLabelPressWinsOverFocus: Story = {
  args: {value: [30, 70]},
  decorators: [padded],
  play: async ({canvas, userEvent: user}) => {
    const [low, high] = (await canvas.findAllByRole('slider')) as [HTMLElement, HTMLElement];
    await pause(200);
    await user.tab();
    await expectLabelOn(low, '30');
    const track = high.parentElement!;
    await user.pointer({keys: '[MouseLeft>]', target: track, coords: pointAt(track, 0.7)});
    await expectLabelOn(high, '70');
    await user.pointer({keys: '[/MouseLeft]', target: track, coords: pointAt(track, 0.7)});
  },
};
/** A disabled range slider shows no label and no tint on a press. */
export const ValueLabelDisabled: Story = {
  args: {value: [30, 70], disabled: true},
  play: async ({canvas, userEvent: user}) => {
    const [low] = (await canvas.findAllByRole('slider')) as [HTMLElement, HTMLElement];
    await pause(200);
    await user.pointer({keys: '[MouseLeft>]', target: low, coords: pointAt(low, 0.5)});
    await pause(200);
    await expect(labelsIn(low)).toHaveLength(0);
    await expect(tintOf(low)).toBeNull();
    await user.pointer({keys: '[/MouseLeft]', target: low, coords: pointAt(low, 0.5)});
  },
};

/** The rail stops short of each thumb, so a thumb's keyboard ring lies on the page, not across the rail. */
export const TrackGap: Story = {
  args: {value: [30, 70]},
  play: async ({canvas}) => {
    const [low, high] = await canvas.findAllByRole('slider');
    const track = low!.parentElement!;
    for (const thumb of [low!, high!]) await waitFor(async () => { await expect(await expectTrackGap(track, thumb)).toHaveLength(3); });
  },
};
/** Thumbs close together and at an end: the pieces with no room are not drawn, and none turns up under a ring. */
export const TrackGapNarrow: Story = {
  args: {value: [0, 4]},
  decorators: [(Frame) => <View style={{width: 320, padding: 16}}><Frame /></View>],
  play: async ({canvas}) => {
    const [low, high] = await canvas.findAllByRole('slider');
    const track = low!.parentElement!;
    for (const thumb of [low!, high!]) await waitFor(async () => { await expect(await expectTrackGap(track, thumb)).toHaveLength(1); });
  },
};

/** A device reads `locationX` from the view that was touched, so a press on the rail has to reach the track itself. */
export const RailTakesNoTouch: Story = {
  args: {value: [30, 70]},
  play: async ({canvas}) => {
    const [low] = await canvas.findAllByRole('slider');
    const track = low!.parentElement!;
    const pieces = await waitFor(async () => {
      const drawn = [...track.querySelectorAll<HTMLElement>('[data-testid="slider-track"]')].filter((p) => p.getBoundingClientRect().width > 0.5);
      await expect(drawn).toHaveLength(3);
      return drawn;
    });
    for (const piece of pieces) {
      const {clientX, clientY} = pointAt(piece, 0.5);
      /* The track, or the touch target that spans it: either way `locationX` counts from the track's left edge. */
      const hit = document.elementFromPoint(clientX, clientY)!;
      await expect(hit.getAttribute('data-testid')).not.toBe('slider-track');
      await expect(hit.getBoundingClientRect().left).toBe(track.getBoundingClientRect().left);
    }
  },
};
/** On device a press on a thumb, or on anything drawn in it, reaches the track, which is where `locationX` counts from.
 * The thumbs stay accessibility elements. On the web they keep the pointer, so a click still focuses one. */
export const ThumbsTakeNoTouchOnDevice: Story = {
  args: {value: [30, 70]},
  play: async ({canvas}) => {
    const thumbs = (await canvas.findAllByRole('slider')) as [HTMLElement, HTMLElement];
    const track = thumbs[0].parentElement!;
    for (const thumb of thumbs) await expect(getComputedStyle(thumb).pointerEvents).not.toBe('none');
    const {OS} = Platform;
    try {
      /* The seam's platform, so the component draws its device branch; a key press renders it again. */
      Platform.OS = 'ios' as typeof OS;
      thumbs[0].focus();
      await userEvent.keyboard('{ArrowRight}');
      await waitFor(() => expect(getComputedStyle(thumbs[1]).pointerEvents).toBe('none'));
      for (const thumb of thumbs) {
        const {clientX, clientY} = pointAt(thumb, 0.5);
        const hit = document.elementFromPoint(clientX, clientY)!;
        await expect(thumb.contains(hit)).toBe(false);
        await expect(track.contains(hit)).toBe(true);
      }
      /* Half of a thumb at either end lies outside the track, and the 44dp track reaches 48dp from above. */
      await expect(hitSlopOf(track)).toEqual({left: 10, right: 10, top: 4, bottom: 0});
    } finally {
      Platform.OS = OS;
    }
  },
};
/** The same gap in RTL, where the low thumb is on the right. */
export const TrackGapRtl: Story = {args: {value: [30, 70]}, decorators: [rtlDirAndFlag], play: TrackGap.play};
