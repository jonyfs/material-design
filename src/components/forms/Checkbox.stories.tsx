import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Checkbox} from './Checkbox';
import {expect, waitFor, within} from 'storybook/test';
import {holdSprings} from '../../testing/holdSprings';
import {motion} from '../../theme/tokens.js';
import {toRNSpring} from '../../theme/spring.js';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {Animated, View} from '../../rn';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';

const meta = {
  title: 'Forms/Checkbox',
  tags: ['autodocs'],
  component: Checkbox,
  args: {checked: false, indeterminate: false, disabled: false, error: false, accessibilityLabel: 'Accept terms'},
  argTypes: {checked: {control: 'boolean'}, indeterminate: {control: 'boolean'}, disabled: {control: 'boolean'}, error: {control: 'boolean'}},
  render: (args) => {
    const [c, setC] = React.useState(!!args.checked);
    const [ind, setInd] = React.useState(!!args.indeterminate);
    React.useEffect(() => setC(!!args.checked), [args.checked]);
    React.useEffect(() => setInd(!!args.indeterminate), [args.indeterminate]);
    return (
      <Checkbox
        {...args}
        checked={c}
        indeterminate={ind}
        onChange={(next) => {
          setInd(false);
          setC(next);
        }}
      />
    );
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Checked: Story = {args: {checked: true}};
export const Indeterminate: Story = {args: {indeterminate: true}};
export const Error: Story = {args: {error: true}};
/* Disabled follows the M3 tones with no root opacity (#210): the box is on-surface, faded once to 38%.
   The check mark is surface, so it reads as a cut-out of the faded box. Error does not show while disabled. */
const disabledBox = async (canvasElement: HTMLElement, paint: 'borderTopColor' | 'backgroundColor') => {
  const box = within(canvasElement).getByRole('checkbox');
  const {content} = await expectDisabledTones(box, {content: 1});
  await expect(getComputedStyle(content[0])[paint]).toBe(toneOf(canvasElement, 'onSurface'));
};
export const DisabledUnchecked: Story = {
  args: {disabled: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => disabledBox(canvasElement, 'borderTopColor'),
};
export const DisabledChecked: Story = {
  args: {disabled: true, checked: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => disabledBox(canvasElement, 'backgroundColor'),
};
export const DisabledError: Story = {
  args: {disabled: true, error: true, checked: true}, decorators: [withToneProbes],
  play: async ({canvasElement}) => disabledBox(canvasElement, 'backgroundColor'),
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The checkbox reaches 48dp square; the 4dp cap per side keeps a stacked list from overlapping, so 200% text stays at 48dp. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('checkbox', {name: 'Accept terms'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('checkbox', {name: 'Accept terms'})), {height: 48, width: 48});
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="checkbox"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="checkbox"]')[0], {radius: 20});
  },
};

const markOf = (control: HTMLElement) => control.querySelector<HTMLElement>('[data-testid="selection-mark"]');
const scaleOf = (mark: HTMLElement) => new DOMMatrix(getComputedStyle(mark).transform).a;

/** The mark grows from 0.6 while it fades in, on the theme's springs. It leaves at once, with the fill it sits on. */
export const MarkAppears: Story = {
  globals: {motion: 'full'},
  play: async ({canvasElement, step}) => {
    const control = await within(canvasElement).findByRole('checkbox');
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
      await step('unchecking removes it at once, on no spring', async () => {
        control.click();
        await waitFor(() => expect(markOf(control)).toBeNull());
        await expect(probe.configs).toHaveLength(2);
      });
    } finally {
      probe.restore();
    }
  },
};

/** Reduced motion: the mark is at full size at once and only fades. */
export const ReducedMotionOnlyFades: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const control = await within(canvasElement).findByRole('checkbox');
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
  args: {checked: true},
  globals: {motion: 'full'},
  beforeEach: () => {
    mountProbe = holdSprings(Animated);
    return mountProbe.restore;
  },
  play: async ({canvasElement}) => {
    const control = await within(canvasElement).findByRole('checkbox');
    await expect(getComputedStyle(markOf(control)!).opacity).toBe('1');
    await expect(scaleOf(markOf(control)!)).toBe(1);
    await expect(mountProbe.configs).toHaveLength(0);
  },
};

/** The mark is centred in the 18dp box at its own 16dp, and quick taps end on the last state with one mark at rest. */
export const MarkAtRest: Story = {
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const control = await within(canvasElement).findByRole('checkbox');
    for (let i = 0; i < 5; i++) {
      control.click();
      await waitFor(() => expect(control).toHaveAttribute('aria-checked', String(i % 2 === 0)));
    }
    await waitFor(() => expect(getComputedStyle(markOf(control)!).opacity).toBe('1'));
    await expect(control.querySelectorAll('[data-testid="selection-mark"]')).toHaveLength(1);
    const box = markOf(control)!.parentElement!.getBoundingClientRect(), glyph = within(control).getByText('check').getBoundingClientRect();
    await expect([box.width, box.height]).toEqual([18, 18]);
    await expect([glyph.width, glyph.height]).toEqual([16, 16]);
    await expect([glyph.left - box.left, glyph.top - box.top]).toEqual([1, 1]);
  },
};
