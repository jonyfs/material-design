import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {SplitButton} from './SplitButton';
import {Icon} from '../core/Icon';
import {Animated, View} from '../../rn';
import {expectAllTargets} from '../../testing/expectHitTarget';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {findStateLayers} from '../../testing/expectStateLayer';
import {holdSprings} from '../../testing/holdSprings';
import {motion} from '../../theme/tokens.js';

const meta = {
  title: 'Expressive/SplitButton',
  tags: ['autodocs'],
  component: SplitButton,
  args: {label: 'Send', variant: 'filled', size: 's', open: false, disabled: false},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'tonal', 'elevated', 'outlined']},
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    open: {control: 'boolean'},
    disabled: {control: 'boolean'},
    onPress: {action: 'press'},
    onToggle: {action: 'toggle'},
  },
} satisfies Meta<typeof SplitButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Tonal: Story = {args: {variant: 'tonal'}};
export const Elevated: Story = {args: {variant: 'elevated'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const WithIcon: Story = {args: {icon: <Icon name="send" />}};
export const Open: Story = {args: {open: true}};
export const Disabled: Story = {args: {disabled: true}};
export const Interactive: Story = {
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    return <SplitButton {...args} open={open} onToggle={() => setOpen((o) => !o)} />;
  },
};

/** Web: the trailing half is a menu button that reports whether it is open. */
export const AriaExpanded: Story = {
  play: async ({canvasElement}) => {
    const more = await within(canvasElement).findByRole('button', {name: 'More actions'});
    await expect(more).toHaveAttribute('aria-haspopup', 'menu');
    await expect(more).toHaveAttribute('aria-expanded', 'false');
  },
};
export const AriaExpandedOpen: Story = {
  args: {open: true},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'More actions'})).toHaveAttribute('aria-expanded', 'true');
  },
};

/** The accessible name of the trailing half can be replaced. */
export const MoreLabelOverride: Story = {
  args: {moreLabel: 'Send options'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Send options'})).toBeTruthy();
  },
};

const SIZES = ['xs', 's', 'm', 'l', 'xl'] as const;
const VARIANTS = ['filled', 'tonal', 'elevated', 'outlined'] as const;
const HEIGHTS = {xs: 32, s: 40, m: 56, l: 96, xl: 136};

const matrix: NonNullable<Story['render']> = (args) => (
  <View style={{gap: 16}}>
    {SIZES.map((size) => (
      <View key={size} style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
        {VARIANTS.map((variant) => <SplitButton key={variant} {...args} size={size} variant={variant} label={`${variant} ${size}`} moreLabel={`more ${variant} ${size}`} />)}
      </View>
    ))}
  </View>
);

/** The two halves of the split button named by `size` and `variant`. */
async function halves(canvasElement: HTMLElement, size: string, variant: string) {
  const c = within(canvasElement);
  const lead = await c.findByRole('button', {name: `${variant} ${size}`});
  const trail = await c.findByRole('button', {name: `more ${variant} ${size}`});
  const a = lead.getBoundingClientRect();
  const b = trail.getBoundingClientRect();
  await expect(Math.abs(a.top - b.top), `${variant} ${size} top`).toBeLessThan(0.5);
  await expect(Math.abs(a.height - b.height), `${variant} ${size} height`).toBeLessThan(0.5);
  await expect(Math.abs(b.left - a.right - 2), `${variant} ${size} gap`).toBeLessThan(0.5);
  return {lead, trail, height: a.height, width: b.width};
}

/** At every size and variant both halves share one height, one top edge and one skin: fill, outline and shadow (#354). */
export const HalvesMatch: Story = {
  argTypes: {size: {control: false}, variant: {control: false}, label: {control: false}, moreLabel: {control: false}},
  render: matrix,
  play: async ({canvasElement}) => {
    for (const size of SIZES) {
      for (const variant of VARIANTS) {
        const {lead, trail, height, width} = await halves(canvasElement, size, variant);
        await expect(Math.abs(height - HEIGHTS[size]), `${variant} ${size} is ${height}dp tall`).toBeLessThan(0.5);
        await expect(width).toBeGreaterThanOrEqual(48);
        const skin = (el: HTMLElement) => {
          const s = getComputedStyle(el);
          return [s.backgroundColor, s.borderTopWidth, s.borderTopColor, s.boxShadow];
        };
        await expect(skin(trail), `${variant} ${size} skin`).toEqual(skin(lead));
      }
    }
  },
};

/** Disabled, both halves carry the same M3 tones, and the 12% layer follows the squared inner corners. */
export const HalvesMatchDisabled: Story = {
  args: {disabled: true},
  argTypes: HalvesMatch.argTypes!,
  render: matrix,
  play: async ({canvasElement}) => {
    for (const size of SIZES) {
      for (const variant of VARIANTS) {
        const {lead, trail} = await halves(canvasElement, size, variant);
        for (const [half, inner] of [[lead, 'borderTopRightRadius'], [trail, 'borderTopLeftRadius']] as const) {
          const {container} = await expectDisabledTones(half, {content: 1, container: 1});
          await expect(getComputedStyle(container[0]!)[inner], `${variant} ${size} ${inner}`).toBe(getComputedStyle(half)[inner]);
        }
      }
    }
  },
};

/** A label that wraps makes both halves taller together, inside the container. */
export const LongLabelNarrow: Story = {
  args: {label: 'Send to everyone in the organisation', icon: <Icon name="send" />},
  render: (args) => <View style={{width: 220}}><SplitButton {...args} /></View>,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const lead = (await c.findByRole('button', {name: /organisation/})).getBoundingClientRect();
    const trail = c.getByRole('button', {name: 'More actions'}).getBoundingClientRect();
    await expect(lead.height).toBeGreaterThan(40.5);
    await expect(Math.abs(lead.height - trail.height)).toBeLessThan(0.5);
    await expect(trail.right - lead.left).toBeLessThanOrEqual(220.5);
    await expect(trail.width).toBeGreaterThanOrEqual(47.5);
  },
};

/** Each half answers presses over 48dp, and neither takes the other's across the 2dp gap. */
export const HitTargets: Story = {
  args: {size: 'xs'},
  decorators: [(Story) => <View style={{padding: 24}}><Story /></View>],
  play: async ({canvasElement}) => {
    await within(canvasElement).findByRole('button', {name: 'More actions'});
    expectAllTargets(canvasElement);
  },
};

/** Web: the hover layer follows the squared inner corner instead of rounding it off. */
export const HoverLayerCorners: Story = {
  play: async ({canvasElement}) => {
    const trail = await within(canvasElement).findByRole('button', {name: 'More actions'});
    await userEvent.hover(trail);
    try {
      await waitFor(() => expect(findStateLayers(trail).length).toBeGreaterThan(0));
      await expect(getComputedStyle(findStateLayers(trail)[0]!).borderTopLeftRadius).toBe(getComputedStyle(trail).borderTopLeftRadius);
    } finally {
      await userEvent.unhover(trail);
    }
  },
};

/** Web: the inner corners are drawn at 8dp. Beside a 9999dp outer corner CSS scales every radius down together and the
 *  inner ones vanish, so the drawn corner is probed here, not the computed style. `l` has no extended target to hit. */
export const InnerCornersDrawn: Story = {
  args: {size: 'l'},
  argTypes: {size: {control: false}},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const lead = await c.findByRole('button', {name: 'Send'});
    const trail = c.getByRole('button', {name: 'More actions'});
    const a = lead.getBoundingClientRect();
    const b = trail.getBoundingClientRect();
    const hits = (el: HTMLElement, x: number, y: number) => el.contains(document.elementFromPoint(x, y));
    await expect([hits(lead, a.right - 1, a.top + 1), hits(trail, b.left + 1, b.top + 1)], 'outside the 8dp corner').toEqual([false, false]);
    await expect([hits(lead, a.right - 5, a.top + 5), hits(trail, b.left + 5, b.top + 5)], 'inside the 8dp corner').toEqual([true, true]);
  },
};

/** What a device would read: react-native-web drops `accessibilityState`, so it is taken from the nearest React fiber. */
function deviceState(control: HTMLElement): unknown {
  type Fiber = {memoizedProps?: Record<string, unknown> | null; return?: Fiber | null};
  const key = Object.keys(control).find((k) => k.startsWith('__reactFiber$'));
  let f: Fiber | null | undefined = key ? (control as unknown as Record<string, Fiber>)[key] : null;
  while (f && !f.memoizedProps?.accessibilityState) f = f.return;
  return f?.memoizedProps?.accessibilityState;
}

/** The angle the chevron is drawn at, in degrees. */
function chevronAngle(trail: HTMLElement): number {
  const glyph = within(trail).getByText('arrow_drop_down');
  let el: HTMLElement | null = glyph;
  while (el && el !== trail && getComputedStyle(el).transform === 'none') el = el.parentElement;
  const m = new DOMMatrix(el && el !== trail ? getComputedStyle(el).transform : 'none');
  return Math.round(Math.abs(Math.atan2(m.b, m.a) * 180 / Math.PI));
}

/** One chevron turns half way round on `standardFastSpatial`, in the colour of the label, and a device hears the open
 *  state as well as the web (#354). */
export const ChevronTurns: Story = {
  argTypes: {open: {control: false}},
  render: Interactive.render!,
  play: async ({canvas, userEvent: user}) => {
    const more = await canvas.findByRole('button', {name: 'More actions'});
    await expect(chevronAngle(more)).toBe(0);
    await expect(deviceState(more)).toEqual({expanded: false, disabled: false});
    await expect(getComputedStyle(within(more).getByText('arrow_drop_down')).color).toBe(getComputedStyle(canvas.getByText('Send')).color);
    const springs = holdSprings(Animated, 1);
    try {
      await user.click(more);
      await waitFor(() => expect(chevronAngle(more)).toBe(180));
      await expect(springs.configs.filter((c) => c.toValue === 1 && c.stiffness === motion.spring.standardFastSpatial.stiffness)).toHaveLength(1);
    } finally {
      springs.restore();
    }
    await expect(deviceState(more)).toEqual({expanded: true, disabled: false});
  },
};

/** Under reduced motion the chevron is simply the other way up. */
export const ChevronReducedMotion: Story = {
  ...ChevronTurns,
  globals: {motion: 'reduced'},
  play: async ({canvas, userEvent: user}) => {
    const more = await canvas.findByRole('button', {name: 'More actions'});
    const springs = holdSprings(Animated);
    try {
      await user.click(more);
      await waitFor(() => expect(chevronAngle(more)).toBe(180));
      await expect(springs.configs).toHaveLength(0);
    } finally {
      springs.restore();
    }
  },
};

/** Disabled, a device still hears that the trailing half is disabled. */
export const DisabledState: Story = {
  args: {disabled: true},
  play: async ({canvas}) => {
    await expect(deviceState(await canvas.findByRole('button', {name: 'More actions'}))).toEqual({expanded: false, disabled: true});
  },
};
