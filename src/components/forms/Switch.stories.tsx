import React from 'react';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Animated, Platform, View} from '../../rn';
import {holdSprings} from '../../testing/holdSprings';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {toRNSpring} from '../../theme/spring.js';
import {Switch} from './Switch';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {contrastRatio} from '../stateLayer-core.js';

const meta = {
  title: 'Forms/Switch',
  tags: ['autodocs'],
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
/** `icons` shows a check when on and a close glyph when off. */
export const WithIcons: Story = {args: {icons: true, value: true}};
/* Disabled follows the M3 tones with no root opacity (#210). Off: the track (surfaceContainerHighest fill,
   on-surface outline) is one 12% layer and the on-surface thumb is 38%. On: the on-surface track is 12% and
   the surface thumb stays opaque, so only the check icon (when shown) is 38%. Off with icons, the close icon
   sits inside the faded thumb, so it takes that one 38% and none of its own. */
export const DisabledOff: Story = {
  args: {disabled: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch');
    const {content, container} = await expectDisabledTones(sw, {content: 1, container: 1});
    await expect(getComputedStyle(container[0]).backgroundColor).toBe(toneOf(canvasElement, 'surfaceContainerHighest'));
    await expect(getComputedStyle(container[0]).borderTopColor).toBe(toneOf(canvasElement, 'onSurface'));
    await expect(content[0].getAttribute('data-testid')).toBe('switch-thumb');
    await expect(getComputedStyle(content[0]).backgroundColor).toBe(toneOf(canvasElement, 'onSurface'));
  },
};
export const DisabledOn: Story = {
  args: {disabled: true, value: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch');
    const {container} = await expectDisabledTones(sw, {content: 0, container: 1});
    await expect(getComputedStyle(container[0]).backgroundColor).toBe(toneOf(canvasElement, 'onSurface'));
    /* On, the layer is filled: no outline of the same colour drawn over the fill (#273). */
    await expect(getComputedStyle(container[0]).borderTopColor).toBe('rgba(0, 0, 0, 0)');
    await expect(getComputedStyle(within(canvasElement).getByTestId('switch-thumb')).backgroundColor).toBe(toneOf(canvasElement, 'surface'));
  },
};
export const DisabledOnWithIcons: Story = {
  args: {disabled: true, value: true, icons: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch');
    await expectDisabledTones(sw, {content: 1, container: 1});
  },
};

export const DisabledOffWithIcons: Story = {
  args: {disabled: true, icons: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch');
    const {content} = await expectDisabledTones(sw, {content: 1, container: 1});
    await expect(content[0].getAttribute('data-testid')).toBe('switch-thumb');
    await expect(getComputedStyle(within(content[0]).getByText('close')).color).toBe(toneOf(canvasElement, 'surfaceContainerHighest'));
  },
};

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

/** The track is the switch's first child that is not the invisible web touch target (`TouchTarget`, aria-hidden). */
const thumbOf = (sw: Element) => sw.querySelector('[data-testid="switch-thumb"]') as HTMLElement;
const trackOf = (sw: Element) => sw.querySelector(':scope > :not([data-md-touch-target])') as HTMLElement;

/** Thumb left edge relative to the track, sampled once per animation frame for `ms`. */
async function sampleThumb(sw: HTMLElement, ms: number, taps: number[] = [0]) {
  const track = trackOf(sw);
  const thumb = thumbOf(sw);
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
const ON_X = 24;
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
  globals: {motion: 'reduced'},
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
    const track = trackOf(sw);
    const thumb = thumbOf(sw);
    const edge = () => Math.round(track.getBoundingClientRect().right - thumb.getBoundingClientRect().right);
    await expect(edge()).toBe(OFF_X);
    await userEvent.click(sw);
    await wait(600);
    await expect(edge()).toBe(ON_X);
  },
};

/** Thumb width while the pointer is held down on the switch, then released. Reduced motion keeps it instant. */
async function pressedWidths(canvasElement: HTMLElement) {
  const sw = await within(canvasElement).findByRole('switch', {name: 'Notifications'});
  const thumb = () => thumbOf(sw);
  const width = () => Math.round(thumb().getBoundingClientRect().width);
  await wait(100);
  const rest = width();
  await userEvent.unhover(sw); // the shared pointer may still sit over the previous story's switch
  await userEvent.hover(sw);
  await userEvent.pointer({keys: '[MouseLeft>]', target: sw});
  await wait(50);
  const pressed = width();
  await userEvent.pointer({keys: '[/MouseLeft]', target: sw});
  await wait(50);
  return {rest, pressed};
}

/* The toolbar global, not a flag set in `beforeEach`: the preview decorator resets that flag on every render.
   Reduced motion leaves no spatial spring in flight, so sizes and positions are read exactly. */
const instantMotion = {motion: 'reduced'};

/** M3: while pressed the thumb is 28dp. From the off end that is a growth from 16, not 16 + 4. */
export const PressedThumbFromOffIs28: Story = {
  args: {accessibilityLabel: 'Notifications', value: false},
  globals: instantMotion,
  play: async ({canvasElement}) => {
    const {rest, pressed} = await pressedWidths(canvasElement);
    await expect(rest).toBe(16);
    await expect(pressed).toBe(28);
  },
};

/** From the on end the thumb also reaches 28dp while pressed. */
export const PressedThumbFromOnIs28: Story = {
  args: {accessibilityLabel: 'Notifications', value: true},
  globals: instantMotion,
  play: async ({canvasElement}) => {
    const {rest, pressed} = await pressedWidths(canvasElement);
    await expect(rest).toBe(24);
    await expect(pressed).toBe(28);
  },
};

/** Off with icons the thumb rests at 24dp, not 16, and still reaches 28dp while pressed. */
export const PressedThumbFromOffWithIconsIs28: Story = {
  args: {accessibilityLabel: 'Notifications', value: false, icons: true},
  globals: instantMotion,
  play: async ({canvasElement}) => {
    const {rest, pressed} = await pressedWidths(canvasElement);
    await expect(rest).toBe(24);
    await expect(pressed).toBe(28);
  },
};

/** M3 icons on both states: close (surfaceContainerHighest) off, check on, on a 24dp thumb that starts 4dp from the off end of the track. */
const iconsOnBothStates = async (canvasElement: HTMLElement, rtl: boolean) => {
  const sw = await within(canvasElement).findByRole('switch', {name: 'Notifications'});
  const thumb = thumbOf(sw);
  const start = () => {
    const a = trackOf(sw).getBoundingClientRect(), b = thumb.getBoundingClientRect();
    return Math.round(rtl ? a.right - b.right : b.left - a.left);
  };
  const glyph = within(thumb).getByText('close');
  await expect(getComputedStyle(glyph).color).toBe(toneOf(canvasElement, 'surfaceContainerHighest'));
  await expect(Math.round(glyph.getBoundingClientRect().height)).toBe(16);
  await expect(Math.round(thumb.getBoundingClientRect().width)).toBe(24);
  await expect(start()).toBe(4);
  await userEvent.click(sw);
  await waitFor(() => expect(start()).toBe(ON_X));
  await expect(Math.round(thumb.getBoundingClientRect().width)).toBe(24);
  await expect(within(thumb).getByText('check')).toBeTruthy();
  await expect(within(thumb).queryByText('close')).toBeNull();
};
export const IconsOnBothStates: Story = {
  args: {accessibilityLabel: 'Notifications', value: false, icons: true}, decorators: [withToneProbes],
  globals: instantMotion,
  play: async ({canvasElement}) => iconsOnBothStates(canvasElement, false),
};
export const IconsOnBothStatesRtl: Story = {
  args: {accessibilityLabel: 'Notifications', value: false, icons: true, rtl: true}, decorators: [withToneProbes],
  globals: instantMotion,
  play: async ({canvasElement}) => iconsOnBothStates(canvasElement, true),
};

/** Reduced motion: the thumb is at its end with no spring, and the one spring that runs carries the colours. */
export const ReducedMotionKeepsColour: Story = {
  args: {accessibilityLabel: 'Notifications', value: false},
  globals: instantMotion,
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch', {name: 'Notifications'});
    const paint = () => [getComputedStyle(trackOf(sw)).backgroundColor, getComputedStyle(trackOf(sw)).borderTopColor, getComputedStyle(thumbOf(sw)).backgroundColor];
    const left = () => thumbOf(sw).getBoundingClientRect().left - trackOf(sw).getBoundingClientRect().left;
    const before = paint();
    const probe = holdSprings(Animated);
    try {
      sw.click();
      await waitFor(() => expect(sw).toHaveAttribute('aria-checked', 'true'));
      await waitFor(() => expect(Math.abs(left() - ON_X)).toBeLessThan(0.05));
      await expect(probe.configs).toHaveLength(1);
      await expect(probe.configs[0].toValue).toBe(1);
      await expect(paint()).toEqual(before); // parked at the start: the colours follow the spring, they do not jump
    } finally {
      probe.restore();
    }
  },
};

const slowSpring = {damping: 1, stiffness: 100, mass: 1};
const slowEffects = {damping: 1, stiffness: 50, mass: 1};
/** A consumer's own theme: springs come from `useTheme().motion`, converted for React Native. */
export const SpringsFromTheTheme: Story = {
  args: {accessibilityLabel: 'Notifications', value: false},
  tags: ['!autodocs'],
  globals: {motion: 'full'},
  decorators: [(Story) => {
    const theme = useTheme();
    const spring = {...theme.motion.spring, standardFastSpatial: slowSpring, standardDefaultEffects: slowEffects};
    return <ThemeContext.Provider value={{...theme, motion: {...theme.motion, spring}}}><Story /></ThemeContext.Provider>;
  }],
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch', {name: 'Notifications'});
    const probe = holdSprings(Animated);
    try {
      sw.click();
      await waitFor(() => expect(sw).toHaveAttribute('aria-checked', 'true'));
      await waitFor(() => expect(probe.configs).toHaveLength(2));
      await expect(probe.configs.map((c) => c.stiffness)).toEqual([100, 50]);
      await expect(probe.configs[0]).toEqual({toValue: 1, ...toRNSpring(slowSpring), useNativeDriver: false});
    } finally {
      probe.restore();
    }
  },
};

/** The press target is at least 48dp at normal text size and 96dp at 200%, measured with real hit tests (web). */
export const HitTarget: Story = {
  args: {accessibilityLabel: 'Hit target'},
  decorators: [(Story) => <TextScaleContext.Provider value={1}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>],
  play: async ({canvasElement}) => {
    expectHitTarget(await within(canvasElement).findByRole('switch'), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  args: {accessibilityLabel: 'Hit target at 200% text'},
  decorators: [(Story) => <TextScaleContext.Provider value={2}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>],
  play: async ({canvasElement}) => {
    expectHitTarget(await within(canvasElement).findByRole('switch'), {height: 96, width: 96});
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="switch"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="switch"]')[0], {
      radius: 20,
      /* M3: the 40dp layer is centred on the handle and overhangs the 32dp track at its ends. */
      contained: false,
      maxSize: 40,
    });
  },
};

/** M3 paints the handle above the state layer: the halo is a sibling before the thumb, never inside it, so the fill is not tinted. */
export const ThumbAboveStateLayer: Story = {
  args: {accessibilityLabel: 'Layer order', value: true},
  play: async ({canvasElement}) => {
    const sw = await within(canvasElement).findByRole('switch', {name: 'Layer order'});
    await userEvent.hover(sw);
    await waitFor(() => expect(findStateLayers(sw).length).toBeGreaterThan(0));
    const thumb = thumbOf(sw);
    for (const layer of findStateLayers(sw)) {
      await expect(thumb.contains(layer)).toBe(false);
      await expect(Boolean(thumb.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_PRECEDING)).toBe(true);
    }
    await userEvent.unhover(sw);
  },
};

/** At the reduced contrast level the M3 token is about 1:1 on the off thumb, so the off icon takes a role that reads. */
export const OffIconAtReducedContrast: Story = {
  args: {icons: true, value: false},
  globals: {contrast: 'reduced'},
  play: async ({canvas}) => {
    const thumb = await canvas.findByTestId('switch-thumb');
    const icon = thumb.firstElementChild!.querySelector<HTMLElement>('*:not(:has(*))')!;
    await waitFor(() => expect(contrastRatio(getComputedStyle(icon).color, getComputedStyle(thumb).backgroundColor)).toBeGreaterThanOrEqual(3));
  },
};
