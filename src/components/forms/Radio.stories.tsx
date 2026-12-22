import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Animated, View} from '../../rn';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {Radio} from './Radio';
import {expect, waitFor, within} from 'storybook/test';
import {holdSprings} from '../../testing/holdSprings';
import {motion} from '../../theme/tokens.js';
import {toRNSpring} from '../../theme/spring.js';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';

const meta = {
  title: 'Forms/Radio',
  tags: ['autodocs'],
  component: Radio,
  args: {selected: false, disabled: false, error: false, accessibilityLabel: 'Option'},
  argTypes: {selected: {control: 'boolean'}, disabled: {control: 'boolean'}, error: {control: 'boolean'}},
  render: (args) => {
    const [s, setS] = React.useState(!!args.selected);
    React.useEffect(() => setS(!!args.selected), [args.selected]);
    return <Radio {...args} selected={s} onSelect={() => setS(true)} />;
  },
} satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = {args: {selected: true}};
export const Error: Story = {args: {error: true}};
export const ErrorSelected: Story = {args: {error: true, selected: true}};
/* Disabled follows the M3 tones with no root opacity (#210): ring and dot are on-surface, faded once to 38%. */
const disabledRing = async (canvasElement: HTMLElement) => {
  const radio = within(canvasElement).getByRole('radio');
  const {content} = await expectDisabledTones(radio, {content: 1});
  await expect(getComputedStyle(content[0]).borderTopColor).toBe(toneOf(canvasElement, 'onSurface'));
  return content[0];
};
export const Disabled: Story = {
  args: {disabled: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => { await disabledRing(canvasElement); },
};
export const DisabledSelected: Story = {
  args: {disabled: true, selected: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const ring = await disabledRing(canvasElement);
    await expect(getComputedStyle(ring.firstElementChild as HTMLElement).backgroundColor).toBe(toneOf(canvasElement, 'onSurface'));
  },
};
export const DisabledError: Story = {
  args: {disabled: true, error: true, selected: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => { await disabledRing(canvasElement); },
};
export const Group: Story = {
  argTypes: {selected: {control: false}},
  render: (args) => {
    const [v, setV] = React.useState('b');
    return (
      <View accessibilityRole="radiogroup" style={{flexDirection: 'row', gap: 16}}>
        {['a', 'b', 'c'].map((k) => (
          <Radio key={k} disabled={args.disabled} error={args.error} selected={v === k} onSelect={() => setV(k)} accessibilityLabel={'Option ' + k} />
        ))}
      </View>
    );
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The radio reaches 48dp square; the 4dp cap per side keeps a stacked list from overlapping, so 200% text stays at 48dp. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('radio', {name: 'Option'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('radio', {name: 'Option'})), {height: 48, width: 48});
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="radio"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="radio"]')[0], {radius: 20});
  },
};

const markOf = (control: HTMLElement) => control.querySelector<HTMLElement>('[data-testid="selection-mark"]');
const scaleOf = (mark: HTMLElement) => new DOMMatrix(getComputedStyle(mark).transform).a;

/** The mark grows from 0.6 while it fades in, on the theme's springs. See `MoveInGroup` for how it leaves. */
export const MarkAppears: Story = {
  globals: {motion: 'full'},
  play: async ({canvasElement, step}) => {
    const control = await within(canvasElement).findByRole('radio');
    const probe = holdSprings(Animated);
    try {
      control.click();
      await waitFor(() => expect(probe.configs).toHaveLength(2));
      await step('it starts small and transparent', async () => {
        await expect(scaleOf(markOf(control)!)).toBeCloseTo(0.6);
        await expect(getComputedStyle(markOf(control)!).opacity).toBe('0');
      });
      await step('scale runs on the spatial token, opacity on the effects token', async () => {
        await expect(probe.configs[0]).toMatchObject({toValue: 1, ...toRNSpring(motion.spring.standardFastSpatial)});
        await expect(probe.configs[1]).toMatchObject({toValue: 1, ...toRNSpring(motion.spring.standardFastEffects)});
      });
    } finally {
      probe.restore();
    }
  },
};

/** Choosing another option: the old dot leaves at once and only the new one moves. */
export const MoveInGroup: Story = {
  ...Group,
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const from = await canvas.findByRole('radio', {name: 'Option b'});
    const to = canvas.getByRole('radio', {name: 'Option c'});
    const probe = holdSprings(Animated);
    try {
      to.click();
      await waitFor(() => expect(probe.configs).toHaveLength(2));
      await expect(markOf(from)).toBeNull();
      await expect(markOf(to)).toBeTruthy();
    } finally {
      probe.restore();
    }
  },
};

/** Reduced motion: the mark is at full size at once and only fades. */
export const ReducedMotionOnlyFades: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const control = await within(canvasElement).findByRole('radio');
    const probe = holdSprings(Animated);
    try {
      control.click();
      await waitFor(() => expect(probe.configs).toHaveLength(1));
      await expect(probe.configs[0]).toMatchObject(toRNSpring(motion.spring.standardFastEffects));
      await expect(scaleOf(markOf(control)!)).toBe(1);
      await expect(getComputedStyle(markOf(control)!).opacity).toBe('0');
    } finally {
      probe.restore();
    }
  },
};

let mountProbe: ReturnType<typeof holdSprings>;
/** A control that is already on when it mounts shows its mark at rest: a list of them does not flicker in. */
export const NoMotionOnMount: Story = {
  args: {selected: true},
  globals: {motion: 'full'},
  beforeEach: () => {
    mountProbe = holdSprings(Animated);
    return mountProbe.restore;
  },
  play: async ({canvasElement}) => {
    const control = await within(canvasElement).findByRole('radio');
    await expect(getComputedStyle(markOf(control)!).opacity).toBe('1');
    await expect(scaleOf(markOf(control)!)).toBe(1);
    await expect(mountProbe.configs).toHaveLength(0);
  },
};

/** The 10dp dot is centred in the 20dp ring. */
export const MarkAtRest: Story = {
  args: {selected: true},
  play: async ({canvasElement}) => {
    const mark = markOf(await within(canvasElement).findByRole('radio'))!;
    const ring = mark.parentElement!.getBoundingClientRect(), dot = mark.getBoundingClientRect();
    await expect([ring.width, ring.height, dot.width, dot.height]).toEqual([20, 20, 10, 10]);
    await expect([dot.left - ring.left, dot.top - ring.top]).toEqual([5, 5]);
  },
};
