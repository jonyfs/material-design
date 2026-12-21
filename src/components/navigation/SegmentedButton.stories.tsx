import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {SegmentedButton} from './SegmentedButton';
import {expectTextInside} from '../../testing/expectTextInside';
import {narrow, narrowRtl} from './storyFrames';
import {expect, spyOn, userEvent, waitFor, within} from 'storybook/test';
import {View, Pressable, Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {toneOf, withToneProbes} from '../../testing/ToneProbes';
import {rtlDirOnly, rtlDirAndFlag} from '../../testing/rtlFrames';

const segments = [
  {key: 'day', label: 'Day'},
  {key: 'week', label: 'Week'},
  {key: 'month', label: 'Month'},
];

const meta = {
  title: 'Navigation/SegmentedButton',
  tags: ['autodocs'],
  component: SegmentedButton,
  args: {segments, selected: ['week'], accessibilityLabel: 'Calendar range', multiSelect: false, disabled: false},
  argTypes: {multiSelect: {control: 'boolean'}, disabled: {control: 'boolean'}},
  render: (args) => {
    const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
    React.useEffect(() => setSel(args.selected ?? []), [args.selected]);
    return <SegmentedButton {...args} selected={sel} onChange={setSel} />;
  },
} satisfies Meta<typeof SegmentedButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/**
 * Single-select is a radio group with roving focus: one tab stop on the selected segment, arrows move
 * selection and focus together (wrapping), Home and End jump to the ends.
 */
export const Keyboard: Story = {
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const radio = (name: string) => canvas.getByRole('radio', {name});
    await step('Tab lands on the selected segment only', async () => {
      await userEvent.tab();
      await expect(radio('Week')).toHaveFocus();
      await expect(radio('Day')).toHaveAttribute('tabindex', '-1');
    });
    await step('ArrowRight moves focus and selection together', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect(radio('Month')).toHaveFocus();
      await expect(radio('Month')).toHaveAttribute('aria-checked', 'true');
      await expect(radio('Week')).toHaveAttribute('aria-checked', 'false');
    });
    await step('Home and End jump to the ends', async () => {
      await userEvent.keyboard('{Home}');
      await expect(radio('Day')).toHaveFocus();
      await expect(radio('Day')).toHaveAttribute('aria-checked', 'true');
      await userEvent.keyboard('{End}');
      await expect(radio('Month')).toHaveFocus();
    });
  },
};
/** Multi-select is a checkbox group on purpose: `role="checkbox"` with `aria-checked`, one Tab stop each. */
export const MultiSelect: Story = {
  args: {multiSelect: true, accessibilityLabel: 'Visible ranges', selected: ['day', 'month']},
  play: async ({canvas, step}) => {
    const week = canvas.getByRole('checkbox', {name: 'Week'});
    await step('segments publish aria-checked', async () => {
      await expect(canvas.getByRole('checkbox', {name: 'Day'})).toHaveAttribute('aria-checked', 'true');
      await expect(week).toHaveAttribute('aria-checked', 'false');
      await expect(week).not.toHaveAttribute('aria-pressed');
    });
    await step('Space toggles the focused segment', async () => {
      week.focus();
      await userEvent.keyboard(' ');
      await expect(week).toHaveAttribute('aria-checked', 'true');
    });
  },
};
export const WithIcons: Story = {
  args: {
    segments: [
      {key: 'list', label: 'List', icon: 'list'},
      {key: 'grid', label: 'Grid', icon: 'grid_view'},
    ],
    selected: ['list'],
    accessibilityLabel: 'View mode',
  },
};
/**
 * Icons with short labels. Every segment has a `label`; an icon-only segment must pass a per-segment
 * `accessibilityLabel` instead, or it is an unnamed radio. The group is named by `accessibilityLabel`.
 * The selected segment shows a check in place of its icon.
 */
export const IconsWithLabels: Story = {
  args: {
    segments: [
      {key: 'left', label: 'Left', icon: 'format_align_left'},
      {key: 'center', label: 'Center', icon: 'format_align_center'},
      {key: 'right', label: 'Right', icon: 'format_align_right'},
    ],
    selected: ['left'],
    accessibilityLabel: 'Text alignment',
  },
};
/** Disabled (#210): content is onSurface at 38%, the outline and a selected segment's container are onSurface at 12%, and no root is faded, so nothing is multiplied. */
export const Disabled: Story = {
  args: {disabled: true},
  decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const group = await within(canvasElement).findByRole('radiogroup');
    const on = toneOf(canvasElement, 'onSurface');
    const {content, container} = await expectDisabledTones(group, {content: 3, container: 3});
    for (const n of content) await expect(getComputedStyle(n.lastElementChild!).color).toBe(on);
    const segs = within(group).getAllByRole('radio');
    for (const [i, layer] of container.entries()) {
      const s = getComputedStyle(layer);
      await expect(s.borderTopColor).toBe(on);
      await expect(s.backgroundColor).toBe(i === 1 ? on : 'rgba(0, 0, 0, 0)');
      /* The layer redraws the segment's own border box, so the outline does not move or change size. */
      const a = segs[i]!.getBoundingClientRect();
      const b = layer.getBoundingClientRect();
      for (const k of ['left', 'top', 'width', 'height'] as const) await expect(Math.abs(a[k] - b[k]), k).toBeLessThan(0.5);
    }
  },
};

/** Icon-only segments name themselves with `accessibilityLabel`; nothing is visible but the glyph. */
export const IconOnly: Story = {
  args: {
    segments: [
      {key: 'list', icon: 'list', accessibilityLabel: 'List view'},
      {key: 'grid', icon: 'grid_view', accessibilityLabel: 'Grid view'},
    ],
    selected: ['list'],
  },
};
const warnCalls = () => (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('SegmentedButton:'));
const unnamedSegments = [
  {key: 'list', icon: 'list'},
  {key: 'grid', icon: 'grid_view', accessibilityLabel: 'Grid view'},
];
/** Dev only: an icon-only segment with no `accessibilityLabel` is an unnamed radio, so it warns once per mount, however
 *  often the group re-renders (#220). Intentionally unnamed; axe's radio-name rule is off for this story only. */
export const WarnsForUnnamedIconSegment: Story = {
  args: {segments: unnamedSegments, selected: ['list'], accessibilityLabel: 'View mode'},
  parameters: {a11y: {config: {rules: [{id: 'aria-toggle-field-name', enabled: false}]}}},
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  render: (args) => {
    const [n, setN] = React.useState(0);
    const {colors} = useTheme();
    return (
      <View>
        <SegmentedButton {...args} />
        <Pressable accessibilityRole="button" accessibilityLabel="Rerender" onPress={() => setN(n + 1)}><Text style={{color: colors.onSurface}}>{`Rerender ${n}`}</Text></Pressable>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const rerender = within(canvasElement).getByRole('button', {name: 'Rerender'});
    await userEvent.click(rerender);
    await userEvent.click(rerender);
    const calls = warnCalls();
    await expect(calls).toHaveLength(1);
    await expect(String(calls[0]![0])).toContain('list');
  },
};
/** Named icon-only segments (and labelled ones) do not warn. */
export const NoWarningWhenNamed: Story = {
  args: IconOnly.args,
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="radio"]').length).toBe(2));
    await expect(warnCalls()).toHaveLength(0);
  },
};
const longSegments = [
  {key: 'today', label: 'Today'},
  {key: 'this-week', label: 'This week'},
  {key: 'this-month', label: 'This month'},
  {key: 'custom', label: 'Custom range'},
];
/** Four two-word segments at 320dp: segments shrink and their labels wrap, so the group never leaves the screen. */
export const LongLabelsNarrow: Story = {args: {segments: longSegments, selected: ['this-week']}, decorators: [narrow], play: ({canvasElement}) => expectTextInside(canvasElement, '[role="radio"]')};
export const LongLabelsNarrowRtl: Story = {args: {segments: longSegments, selected: ['this-week']}, decorators: [narrowRtl], play: ({canvasElement}) => expectTextInside(canvasElement, '[role="radio"]')};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="radio"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="radio"]')[0], {programmaticFocus: true});
  },
};

/** Web: the focused item is raised above its siblings, so the ring that bleeds into a neighbour is never painted over by it. */
export const FocusRingAboveNeighbours: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="radio"]').length).toBeGreaterThan(1));
    const items = [...canvasElement.querySelectorAll<HTMLElement>('[role="radio"]')];
    await userEvent.keyboard('{Shift}');
    items[1].focus();
    await waitFor(() => expect(items[1].querySelector('[data-focus-ring]')).not.toBeNull());
    expect(Number(getComputedStyle(items[1]).zIndex)).toBeGreaterThanOrEqual(1);
    expect(Number(getComputedStyle(items[1]).zIndex)).toBeGreaterThan(Number(getComputedStyle(items[0]).zIndex) || 0);
    items[1].blur();
    await waitFor(() => expect(Number(getComputedStyle(items[1]).zIndex) || 0).toBeLessThanOrEqual(0));
  },
};

/** Every edge, outer and inner, is one 1dp outline. Half-pixel borders on both sides of a seam render as 1px each
 *  at 1x density, so the inner dividers came out twice as thick as the outline. */
const oneDpSeamsPlay: Story['play'] = async ({canvasElement}) => {
  await waitFor(() => expect(canvasElement.querySelectorAll('[role="radio"]').length).toBe(3));
  /* In screen order, left to right, so the same check holds when RTL puts the first segment on the right. */
  const items = [...canvasElement.querySelectorAll<HTMLElement>('[role="radio"]')]
    .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
  const w = (el: HTMLElement, side: 'Left' | 'Right') => parseFloat(getComputedStyle(el)[`border${side}Width`]);
  expect(w(items[0]!, 'Left')).toBe(1);
  expect(w(items[2]!, 'Right')).toBe(1);
  for (let i = 0; i < items.length - 1; i++) expect(w(items[i]!, 'Right') + w(items[i + 1]!, 'Left')).toBe(1);
};
export const OneDpSeams: Story = {play: oneDpSeamsPlay};
/** The same 1dp seams right to left: logical start/end borders mirror, so no seam doubles and no outer edge goes missing. */
export const OneDpSeamsRtl: Story = {decorators: [rtlDirAndFlag], play: oneDpSeamsPlay};

/* Right to left: Day sits at the right edge, so ArrowRight goes to the PREVIOUS segment (Week to Day). */
const rtlSegmentedPlay: Story['play'] = async ({canvasElement}) => {
  const radio = (name: string) => within(canvasElement).getByRole('radio', {name});
  await userEvent.tab();
  await expect(radio('Week')).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect(radio('Day')).toHaveFocus();
  await expect(radio('Day')).toHaveAttribute('aria-checked', 'true');
  await userEvent.keyboard('{ArrowLeft}');
  await expect(radio('Week')).toHaveFocus();
};
/** `dir="rtl"` without the React Native flag mirrors the arrows (the roving-focus hook reads the DOM direction). */
export const KeyboardRtlDirOnly: Story = {decorators: [rtlDirOnly], play: rtlSegmentedPlay};
/** `dir="rtl"` with the flag on: same behaviour. */
export const KeyboardRtlDirAndFlag: Story = {decorators: [rtlDirAndFlag], play: rtlSegmentedPlay};
/** The disabled seams stay one 1dp line each, also right to left. */
export const DisabledSeamsRtl: Story = {args: {disabled: true}, decorators: [rtlDirAndFlag], play: oneDpSeamsPlay};
