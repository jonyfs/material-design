import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import React from 'react';
import {Animated, View, Pressable, Text} from '../../rn';
import {Button} from './Button';
import {Fab} from './Fab';
import {expectTabOrder, expectFocusKeptOnEnter} from '../../testing/expectKeyboardFocus';
import {Icon} from '../core/Icon';
import {expect, spyOn, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {ThemeContext, FALLBACK_THEME} from '../../theme/ThemeContext';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectDeviceSlopMatchesWeb} from '../../testing/expectDeviceSlop';
import {holdExit} from '../../testing/holdExit';
import {holdSprings} from '../../testing/holdSprings';
import {expectPressKeepsElevation} from '../../testing/expectPressedElevation';

const meta = {
  title: 'Buttons/Fab',
  tags: ['autodocs'],
  component: Fab,
  args: {variant: 'primary', size: 'medium', icon: <Icon name="add" />, accessibilityLabel: 'Create'},
  argTypes: {
    variant: {control: 'select', options: ['surface', 'primary', 'secondary', 'tertiary']},
    size: {control: 'select', options: ['small', 'medium', 'large']},
    label: {control: 'text'},
    // Only an extended FAB can collapse.
    expanded: {control: 'boolean', if: {arg: 'label', truthy: true}},
  },
} satisfies Meta<typeof Fab>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Surface: Story = {args: {variant: 'surface'}};
export const Secondary: Story = {args: {variant: 'secondary'}};
export const Tertiary: Story = {args: {variant: 'tertiary'}};
export const Small: Story = {args: {size: 'small'}};
export const Large: Story = {args: {size: 'large'}};
export const Extended: Story = {args: {label: 'Compose', icon: <Icon name="edit" />, accessibilityLabel: 'Compose'}};

/** A long extended label wraps inside the FAB instead of overflowing its container. */
export const LongLabelNarrow: Story = {
  args: {label: 'Compose a new message to your whole team', icon: <Icon name="edit" />, accessibilityLabel: undefined},
  render: (args) => (
    <View style={{width: 220}}>
      <Fab {...args} />
    </View>
  ),
};

export const Rtl: Story = {
  args: {label: 'Compose', icon: <Icon name="edit" />, accessibilityLabel: undefined},
  render: (args) => (
    <View style={{direction: 'rtl', width: 240} as object}>
      <Fab {...args} />
    </View>
  ),
};

/** Dev only: an icon-only FAB with no name warns once per mount, however often it re-renders. */
// Intentionally unnamed: this story checks the missing-label warning. axe's button-name rule is off here only.
export const WarnsOncePerMount: Story = {
  args: {accessibilityLabel: undefined},
  parameters: {a11y: {config: {rules: [{id: 'button-name', enabled: false}]}}},
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  render: (args) => {
    const [n, setN] = React.useState(0);
    return (
      <View>
        <Fab {...args} />
        <Pressable accessibilityRole="button" onPress={() => setN(n + 1)}><Text>{`Rerender ${n}`}</Text></Pressable>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const rerender = within(canvasElement).getByRole('button', {name: /^Rerender/});
    /* #225: both stops take Tab in order with a visible indicator, and a rerender from the keyboard keeps focus. */
    await expectTabOrder(canvasElement, [canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[0]!, rerender]);
    await expectFocusKeptOnEnter(rerender);
    rerender.blur();
    await userEvent.click(rerender);
    await userEvent.click(rerender);
    await userEvent.click(rerender);
    const calls = (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('Fab:'));
    await expect(calls).toHaveLength(1);
  },
};

/** StrictMode renders twice and remounts effects in development; the missing-name warning must still fire exactly once. */
// Intentionally unnamed, for the same reason as WarnsOncePerMount.
export const WarnsOnceUnderStrictMode: Story = {
  args: {accessibilityLabel: undefined},
  parameters: {a11y: {config: {rules: [{id: 'button-name', enabled: false}]}}},
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  render: (args) => {
    const [n, setN] = React.useState(0);
    return (
      <React.StrictMode>
        <View>
          <Fab {...args} />
          <Pressable accessibilityRole="button" onPress={() => setN(n + 1)}><Text>{`Rerender ${n}`}</Text></Pressable>
        </View>
      </React.StrictMode>
    );
  },
  play: async ({canvasElement}) => {
    const rerender = within(canvasElement).getByRole('button', {name: /^Rerender/});
    /* #225: under StrictMode too, both stops take Tab in order with a visible indicator, and focus survives a rerender. */
    await expectTabOrder(canvasElement, [canvasElement.querySelectorAll<HTMLElement>('[role="button"]')[0]!, rerender]);
    await expectFocusKeptOnEnter(rerender);
    rerender.blur();
    await userEvent.click(rerender);
    const calls = (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('Fab:'));
    await expect(calls).toHaveLength(1);
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The FAB is 56dp already, so text size changes nothing. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Create'})), {height: 56, width: 56});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Create'})), {height: 56, width: 56});
  },
};

/** Web: M3 lifts a FAB on hover from level 3 to 4 and drops it back after. */
export const HoverLift: Story = {
  play: async ({canvasElement}) => {
    const fab = within(canvasElement).getByRole('button', {name: 'Create'});
    const rest = getComputedStyle(fab).boxShadow;
    await expect(rest).not.toBe('none');
    await userEvent.hover(fab);
    await waitFor(() => expect(getComputedStyle(fab).boxShadow).not.toBe(rest));
    await userEvent.unhover(fab);
    await waitFor(() => expect(getComputedStyle(fab).boxShadow).toBe(rest));
  },
};

/** Web: M3 keeps level 3 while pressed, so a press under the pointer drops the hover lift. */
export const PressDropsHoverLift: Story = {
  play: async ({canvasElement}) => {
    const fab = within(canvasElement).getByRole('button', {name: 'Create'});
    const rest = getComputedStyle(fab).boxShadow;
    await userEvent.hover(fab);
    await waitFor(() => expect(getComputedStyle(fab).boxShadow).not.toBe(rest));
    await userEvent.pointer({keys: '[MouseLeft>]', target: fab});
    await waitFor(() => expect(getComputedStyle(fab).boxShadow).toBe(rest));
    await userEvent.pointer({keys: '[/MouseLeft]', target: fab});
    await userEvent.unhover(fab);
  },
};

/** M3: a FAB stays at level 3 while pressed; the state layer carries the press (#230). */
export const PressKeepsElevation: Story = {
  play: async ({canvasElement}) => {
    await expectPressKeepsElevation(await within(canvasElement).findByRole('button', {name: 'Create'}));
  },
};

/** Under a theme with its own `typeface.plain` the extended label takes that family; the icon keeps Material Symbols. */
export const CustomTypeface: Story = {
  args: {label: 'Compose', icon: <Icon name="edit" />, accessibilityLabel: 'Compose'},
  decorators: [(Story) => (
    <ThemeContext.Provider value={{...FALLBACK_THEME, typeface: {...FALLBACK_THEME.typeface, plain: 'Acme Sans'}} as any}>
      <Story />
    </ThemeContext.Provider>
  )],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(getComputedStyle(c.getByText('Compose')).fontFamily).toContain('Acme Sans');
    await expect(getComputedStyle(c.getByText('edit')).fontFamily).toContain('Material Symbols');
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the FAB. */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** At 200% text a small and a medium FAB reach 4dp past each side on the web; the device `hitSlop` is the same (#353). */
export const DeviceTarget200: Story = {
  decorators: [atScale(2)],
  render: (args) => (
    <View style={{gap: 24}}>
      <Fab {...args} size="small" accessibilityLabel="Small" />
      <Fab {...args} size="medium" accessibilityLabel="Medium" />
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const name of ['Small', 'Medium']) {
      await expect(await expectDeviceSlopMatchesWeb(await c.findByRole('button', {name}))).toEqual({top: 4, bottom: 4, left: 4, right: 4});
    }
  },
};

/** The extended label takes its metrics from the theme's labelLarge, not from literals (#354). */
export const LabelFollowsTypeScale: Story = {
  args: {label: 'Compose', icon: <Icon name="edit" />, accessibilityLabel: 'Compose'},
  decorators: [(Story) => (
    <ThemeContext.Provider value={{...FALLBACK_THEME, typescale: {...FALLBACK_THEME.typescale, labelLarge: {fontSize: 18, lineHeight: 26, fontWeight: '700', letterSpacing: 1}}} as any}>
      <Story />
    </ThemeContext.Provider>
  )],
  play: async ({canvasElement}) => {
    const s = getComputedStyle(within(canvasElement).getByText('Compose'));
    await expect([s.fontSize, s.lineHeight, s.fontWeight, s.letterSpacing]).toEqual(['18px', '26px', '700', '1px']);
  },
};

const PINS = {start: {start: 16}, end: {end: 16}, centre: {alignSelf: 'center', position: 'relative'}} as const;
const Pinned: NonNullable<Story['render']> = ({label = 'Compose', ...args}) => {
  const [expanded, setExpanded] = React.useState(true);
  return (
    <View style={{width: 360, gap: 8}}>
      {Object.entries(PINS).map(([pin, style]) => (
        <View key={pin} style={{height: 64}}><Fab {...args} label={label} accessibilityLabel={`${label}, ${pin}`} expanded={expanded} style={{position: 'absolute', ...style}} /></View>
      ))}
      <Pressable accessibilityRole="button" accessibilityLabel="Scroll" onPress={() => setExpanded((e) => !e)}><Icon name="swap_vert" /></Pressable>
    </View>
  );
};

const Collapsible: NonNullable<Story['render']> = ({label = 'Compose', ...args}) => {
  const [expanded, setExpanded] = React.useState(true);
  return (
    <View style={{gap: 16, alignItems: 'flex-start'}}>
      <Fab {...args} label={label} expanded={expanded} />
      <Fab icon={<Icon name="edit" />} accessibilityLabel="Icon only" />
      <Pressable accessibilityRole="button" accessibilityLabel="Scroll" onPress={() => setExpanded((e) => !e)}><Icon name="swap_vert" /></Pressable>
    </View>
  );
};

/** `expanded={false}` leaves exactly an icon FAB, with the name the label gave it, and back (#354). */
export const Collapses: Story = {
  args: {label: 'Compose', icon: <Icon name="edit" />, accessibilityLabel: undefined},
  argTypes: {expanded: {control: false}},
  render: Collapsible,
  play: async ({canvas, userEvent: user}) => {
    const fab = await canvas.findByRole('button', {name: 'Compose'});
    const box = (el: HTMLElement) => [el.offsetWidth, el.offsetHeight, getComputedStyle(el).borderTopLeftRadius];
    const wide = box(fab);
    await expect(wide[0]).toBeGreaterThan(100);
    await user.click(canvas.getByRole('button', {name: 'Scroll'}));
    await waitFor(() => expect(canvas.queryByText('Compose')).toBeNull());
    await expect(canvas.getByRole('button', {name: 'Compose'})).toBe(fab);
    await expect(box(fab)).toEqual(box(canvas.getByRole('button', {name: 'Icon only'})));
    await user.click(canvas.getByRole('button', {name: 'Scroll'}));
    await waitFor(() => expect(box(fab)).toEqual(wide));
  },
};

/** The label leaves before the width changes: while it fades the FAB keeps its full width, so no frame lays it out again. */
export const CollapseKeepsWidthWhileFading: Story = {
  ...Collapses,
  play: async ({canvas, userEvent: user}) => {
    const fab = await canvas.findByRole('button', {name: 'Compose'});
    const wide = fab.offsetWidth;
    const animated = Animated as any;
    const timing = animated.timing;
    let finish = () => {};
    animated.timing = (value: any, config: any) => ({
      start: (done: (r: {finished: boolean}) => void) => {
        value.setValue(0.5);
        finish = () => { value.setValue(config.toValue); done({finished: true}); };
      },
    });
    try {
      await user.click(canvas.getByRole('button', {name: 'Scroll'}));
      const label = canvas.getByText('Compose').parentElement!;
      await waitFor(() => expect(getComputedStyle(label).opacity).toBe('0.5'));
      await expect(getComputedStyle(label).transform).toBe('matrix(1, 0, 0, 1, -4, 0)');
      await expect(fab.offsetWidth).toBe(wide);
      finish();
      await waitFor(() => expect(fab.offsetWidth).toBe(56));
    } finally {
      animated.timing = timing;
    }
  },
};

/** With no icon there is nothing to collapse to, so the label stays. */
export const NoIconStaysExtended: Story = {
  args: {label: 'Compose', icon: undefined, accessibilityLabel: undefined, expanded: false},
  play: async ({canvas}) => { await expect(await canvas.findByText('Compose')).toBeVisible(); },
};

const iconX = (fab: HTMLElement) => within(fab).getByText('edit').getBoundingClientRect().left;

/** The icon travels to where it will be before the width changes, and back after it grows, so no frame moves it at once. The
 *  way is measured: it differs with the edge the FAB is pinned to, and the direction of the page (#354). */
export const IconTravels: Story = {
  args: {label: 'Compose', icon: <Icon name="edit" />},
  argTypes: {expanded: {control: false}, accessibilityLabel: {control: false}},
  render: Pinned,
  play: async ({canvas, userEvent: user}) => {
    const pins = Object.keys(PINS);
    const fabs = await Promise.all(pins.map((name) => canvas.findByRole('button', {name: `Compose, ${name}`})));
    const toggle = canvas.getByRole('button', {name: 'Scroll'});
    const xs = () => fabs.map(iconX);
    const close = (a: number[], b: number[], what: string) => a.forEach((x, i) => expect(Math.abs(x - b[i]!), `${what}, ${pins[i]}: ${x} and ${b[i]}`).toBeLessThan(1));
    const landed = (width: 'narrow' | 'wide') => waitFor(() => fabs.forEach((f) => width === 'narrow' ? expect(f.offsetWidth).toBe(56) : expect(f.offsetWidth).toBeGreaterThan(100)));
    const wide = xs();
    await user.click(toggle);
    await landed('narrow');
    const narrow = xs();
    await expect(Math.abs(narrow[1]! - wide[1]!)).toBeGreaterThan(50);
    await user.click(toggle);
    await landed('wide');
    await waitFor(() => close(xs(), wide, 'back at rest'));

    const labels = () => canvas.getAllByText('Compose');
    const before = labels();
    const hold = holdSprings(Animated, 0);
    try {
      for (const [from, to, what] of [[wide, narrow, 'collapse'], [narrow, wide, 'expand']] as const) {
        hold.at(0);
        await user.click(toggle);
        await landed('wide');
        await waitFor(() => close(xs(), from, `${what} starts where it was`));
        /* Measuring must not remount the label: that detaches its fade, which then never ends, and the FAB stays wide. */
        if (what === 'collapse') labels().forEach((l, i) => expect(l).toBe(before[i]));
        hold.at(0.5);
        await waitFor(() => close(xs(), from.map((x, i) => (x + to[i]!) / 2), `${what} half way`));
        hold.at(1);
        await waitFor(() => close(xs(), to, `${what} arrives`));
        await expect(fabs[1]!.offsetWidth, 'still wide when it arrives').toBeGreaterThan(100);
        hold.release();
        if (what === 'collapse') await landed('narrow');
        close(xs(), to, `${what} done`);
      }
    } finally {
      hold.restore();
    }
  },
};
export const IconTravelsRtl: Story = {
  ...IconTravels,
  decorators: [(Story) => <View {...({dir: 'rtl'} as object)}><Story /></View>],
};

/** Under reduced motion nothing travels: the width and the icon change together. */
export const CollapseReducedMotion: Story = {
  ...IconTravels,
  globals: {motion: 'reduced'},
  play: async ({canvas, userEvent: user}) => {
    const fab = await canvas.findByRole('button', {name: 'Compose, end'});
    const springs = holdSprings(Animated);
    try {
      for (const width of [56, fab.offsetWidth]) {
        await user.click(canvas.getByRole('button', {name: 'Scroll'}));
        await waitFor(() => expect(fab.offsetWidth).toBe(width));
      }
      await expect(springs.configs).toHaveLength(0);
    } finally {
      springs.restore();
    }
  },
};

/** The label slides out towards the icon also where the page is right to left only through `dir`. */
export const CollapseSlideRtl: Story = {
  ...Collapses,
  decorators: [(Story) => <View {...({dir: 'rtl'} as object)}><Story /></View>],
  play: async ({canvas, userEvent: user}) => {
    await canvas.findByRole('button', {name: 'Compose'});
    const animated = Animated as any;
    const timing = animated.timing;
    let finish = () => {};
    animated.timing = (value: any, config: any) => ({
      start: (done: (r: {finished: boolean}) => void) => {
        value.setValue(0.5);
        finish = () => { value.setValue(config.toValue); done({finished: true}); };
      },
    });
    try {
      await user.click(canvas.getByRole('button', {name: 'Scroll'}));
      await waitFor(() => expect(getComputedStyle(canvas.getByText('Compose').parentElement!).transform).toBe('matrix(1, 0, 0, 1, 4, 0)'));
      finish(); // the accessibility check runs on what is left on screen, and a label is not read half faded
      await waitFor(() => expect(canvas.queryByText('Compose')).toBeNull());
    } finally {
      animated.timing = timing;
    }
  },
};

/** Buttons flip `expanded` and take the label away or give it back, so a story can do one in the middle of the other. */
function LabelComesAndGoes({label, expanded: _expanded, ...args}: React.ComponentProps<typeof Fab>) {
  const [open, setOpen] = React.useState(true);
  const [named, setNamed] = React.useState(true);
  return (
    <View style={{gap: 16, alignItems: 'flex-start'}}>
      <Button onPress={() => setOpen((o) => !o)}>Scroll</Button>
      <Button onPress={() => setNamed((n) => !n)}>Swap label</Button>
      <Fab {...args} label={named ? label : undefined} expanded={open} />
    </View>
  );
}

/** A label that goes away while the FAB changes width, and comes back later, finds it at rest: not stuck wide with a faded label. */
export const LabelLeavesMidway: Story = {
  parameters: {a11y: {test: 'error'}},
  args: {label: 'Compose', icon: <Icon name="edit" />, accessibilityLabel: 'Compose'},
  argTypes: {expanded: {control: false}},
  globals: {motion: 'full'},
  render: (args) => <LabelComesAndGoes {...args} />,
  play: async ({canvas, userEvent: user}) => {
    const fab = await canvas.findByRole('button', {name: 'Compose'});
    const wide = fab.offsetWidth;
    const swap = canvas.getByRole('button', {name: 'Swap label'});
    for (const [toward, width] of [[0, 56], [1, wide]] as const) {
      const fade = holdExit(Animated, toward);
      const springs = holdSprings(Animated, 0.5);
      try {
        await user.click(canvas.getByRole('button', {name: 'Scroll'}));
        await waitFor(() => expect(springs.targets).toHaveLength(1));
        await waitFor(() => expect(getComputedStyle(canvas.getByText('Compose').parentElement!).opacity).toBe('0.5'));
        await user.click(swap);
        await waitFor(() => expect(canvas.queryByText('Compose')).toBeNull());
        await expect(fab.offsetWidth).toBe(56);
        await user.click(swap);
        await waitFor(() => expect(fab.offsetWidth).toBe(width));
        const label = canvas.queryByText('Compose');
        if (toward === 0) await expect(label).toBeNull();
        else await expect(getComputedStyle(label!.parentElement!).opacity).toBe('1');
      } finally {
        fade.restore();
        springs.restore();
      }
    }
  },
};
