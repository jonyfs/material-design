// @ts-expect-error react-dom ships no types and the project does not install them
import {createPortal} from 'react-dom';
import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Animated, View, Text, ScrollView} from '../../rn';
import {expect, spyOn, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers, expectOutlineKept} from '../../testing/expectStateLayer';
import {ThemeContext, FALLBACK_THEME, useTheme} from '../../theme/ThemeContext';
import {Button} from './Button';
import {expectTabOrder, expectFocusKeptOnEnter} from '../../testing/expectKeyboardFocus';
import {Icon} from '../core/Icon';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';
import {expectOutlinedDisabledTones} from '../../testing/expectDisabledTones';
import {expectPressKeepsElevation} from '../../testing/expectPressedElevation';
import {countAnimated} from '../../testing/motionProbe';
import {holdSprings} from '../../testing/holdSprings';
import {radiiOf, whilePressed} from '../../testing/buttonShape';
import {findStateLayers} from '../../testing/expectStateLayer';

const meta = {
  title: 'Buttons/Button',
  tags: ['autodocs'],
  component: Button,
  args: {children: 'Save changes', variant: 'filled', size: 's'},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'tonal', 'elevated', 'outlined', 'text']},
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    shape: {control: 'select', options: ['round', 'square']},
    align: {control: 'select', options: ['center', 'start']},
    disabled: {control: 'boolean'},
    minTarget: {control: 'number'},
    maxSlop: {control: 'object'},
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {};
export const Tonal: Story = {args: {variant: 'tonal'}};
export const Elevated: Story = {args: {variant: 'elevated'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const TextButton: Story = {args: {variant: 'text', children: 'Learn more'}};
/** Web: a disabled button is exposed as disabled to assistive technology, and an enabled one is not. */
export const Disabled: Story = {
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const button = within(canvasElement).getByRole('button', {name: 'Save changes'});
    await expect(button).toHaveAttribute('aria-disabled', 'true');
  },
};
/** Web: a disabled outlined button keeps its root at full opacity, fades the label once to 38%, and
 *  draws the outline in onSurface at 12% over exactly the button's border box (#230). */
export const OutlinedDisabled: Story = {
  args: {variant: 'outlined', disabled: true},
  play: async ({canvasElement}) => {
    await expectOutlinedDisabledTones(await within(canvasElement).findByRole('button', {name: 'Save changes'}));
  },
};
/* Paints whatever colour Button hands it, so a play test can read the colour the icon really got. */
function ColorProbe({color, testID = 'color-probe'}: {color?: string; size?: number; testID?: string}) {
  return <View testID={testID} style={{width: 18, height: 18, backgroundColor: color}} />;
}

/** An icon that names its own colour keeps it while enabled; a disabled button draws it in on-surface (at 38%), like IconButton (#210). */
export const CallerColor: Story = {
  /* The story draws one enabled and one disabled button side by side, so a `disabled` control has nothing to change. */
  argTypes: {disabled: {control: false}},
  render: ({disabled: _disabled, ...args}) => {
    const {colors} = useTheme();
    return (
      <View style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}>
        <Button {...args} icon={<ColorProbe color={colors.tertiary} />}>Enabled</Button>
        <ColorProbe color={colors.tertiary} testID="reference" />
        <Button {...args} disabled icon={<ColorProbe color={colors.tertiary} testID="disabled-probe" />}>Disabled</Button>
        <ColorProbe color={colors.onSurface} testID="disabled-reference" />
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const bg = (id: string) => getComputedStyle(c.getByTestId(id)).backgroundColor;
    await c.findByTestId('color-probe');
    await expect(bg('color-probe')).toBe(bg('reference'));
    await expect(bg('disabled-probe')).toBe(bg('disabled-reference'));
  },
};
/** The enabled half stays enabled whatever `disabled` arrives in args (#270): only the second button is disabled. */
export const CallerColorDisabledArg: Story = {
  ...CallerColor,
  args: {disabled: true},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(c.getByRole('button', {name: 'Enabled'})).not.toHaveAttribute('aria-disabled', 'true');
    await expect(c.getByRole('button', {name: 'Disabled'})).toHaveAttribute('aria-disabled', 'true');
    const bg = (id: string) => getComputedStyle(c.getByTestId(id)).backgroundColor;
    await expect(bg('color-probe')).toBe(bg('reference'));
  },
};
export const EnabledNotAriaDisabled: Story = {
  play: async ({canvasElement}) => {
    const button = within(canvasElement).getByRole('button', {name: 'Save changes'});
    await expect(button).not.toHaveAttribute('aria-disabled', 'true');
  },
};
export const WithIcon: Story = {args: {icon: <Icon name="add" />, children: 'Add item'}};

/** A label longer than its container wraps inside the button instead of overflowing it. */
export const LongLabelNarrow: Story = {
  args: {children: 'Continue with your organisation account', icon: <Icon name="login" />},
  render: (args) => (
    <View style={{width: 200}}>
      <Button {...args} />
    </View>
  ),
};

export const LongLabelFullWidth: Story = {
  args: {children: 'Continue with your organisation account', variant: 'outlined', align: 'start'},
  render: (args) => (
    <View style={{width: '100%', maxWidth: 360}}>
      <Button {...args} style={{alignSelf: 'stretch'}} />
    </View>
  ),
};

export const Rtl: Story = {
  args: {children: 'Save changes', icon: <Icon name="add" />, trailingIcon: <Icon name="arrow_forward" />},
  render: (args) => (
    <View style={{direction: 'rtl', width: 280} as object}>
      <Button {...args} />
    </View>
  ),
};

/**
 * Ruler: a 48dp bar sits behind each button. The button keeps its drawn height (xs 32, s 40) but its
 * pressable reaches the whole bar. The play step proves it: a point 3dp above the xs button still
 * lands on the button, and the rows do not move.
 */
export const TouchTargetRuler: Story = {
  render: () => {
    const {colors, typescale} = useTheme();
    return (
      <View style={{gap: 24}}>
        {(['xs', 's', 'm'] as const).map((size) => (
          <View key={size} style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
            <View style={{height: 48, justifyContent: 'center', borderTopWidth: 1, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: colors.outline}}>
              <Button size={size} accessibilityLabel={`Size ${size}`}>{`Size ${size}`}</Button>
            </View>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>48dp ruler</Text>
          </View>
        ))}
      </View>
    );
  },
  play: async ({canvasElement, step}) => {
    for (const size of ['xs', 's', 'm']) {
      await step(`${size}: the pressable reaches at least 48dp`, async () => {
        const btn = canvasElement.querySelector(`[aria-label="Size ${size}"]`) as HTMLElement;
        const r = btn.getBoundingClientRect();
        const extender = btn.querySelector('[data-md-touch-target]') as HTMLElement | null;
        const reach = extender ? extender.getBoundingClientRect() : r;
        await expect(Math.round(Math.max(r.height, reach.height))).toBeGreaterThanOrEqual(48);
        const above = document.elementFromPoint(r.left + r.width / 2, r.top - 3);
        const inside = size === 'm' ? true : btn.contains(above);
        await expect(inside).toBe(true);
      });
    }
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The button reaches 48dp tall, and 96dp at 200% text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Save changes'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Save changes'})), {height: 96, width: 48});
  },
};

/** M3: an elevated button stays at level 1 while pressed; the state layer carries the press, the surface does not drop flat (#230). */
export const ElevatedPressKeepsElevation: Story = {
  args: {variant: 'elevated'},
  play: async ({canvasElement}) => {
    await expectPressKeepsElevation(await within(canvasElement).findByRole('button', {name: 'Save changes'}));
  },
};

/** Web: M3 lifts a button on hover, elevated from level 1 to 2, filled and tonal from 0 to 1, and drops it back after.
    Outlined and text buttons have no hover elevation. (A disabled button takes no pointer events, so it cannot be hovered.) */
export const HoverLift: Story = {
  render: () => (
    <View style={{gap: 16, alignItems: 'flex-start'}}>
      {(['elevated', 'filled', 'tonal', 'outlined', 'text'] as const).map((v) => (
        <Button key={v} variant={v} onPress={() => {}}>{`Hover ${v}`}</Button>
      ))}
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const v of ['elevated', 'filled', 'tonal']) {
      const button = c.getByRole('button', {name: `Hover ${v}`});
      const rest = getComputedStyle(button).boxShadow;
      if (v === 'elevated') await expect(rest).not.toBe('none');
      else await expect(rest).toBe('none');
      await userEvent.hover(button);
      await waitFor(() => expect(getComputedStyle(button).boxShadow).not.toBe(rest));
      await expect(getComputedStyle(button).boxShadow).not.toBe('none');
      await userEvent.unhover(button);
      await waitFor(() => expect(getComputedStyle(button).boxShadow).toBe(rest));
    }
    for (const v of ['outlined', 'text']) {
      const button = c.getByRole('button', {name: `Hover ${v}`});
      await userEvent.hover(button);
      await new Promise((r) => setTimeout(r, 50));
      await expect(getComputedStyle(button).boxShadow).toBe('none');
      await userEvent.unhover(button);
    }
  },
};

/** Web: M3 keeps the resting elevation while pressed, so a press under the pointer drops the hover lift. */
export const PressDropsHoverLift: Story = {
  args: {variant: 'elevated'},
  play: async ({canvasElement}) => {
    const button = within(canvasElement).getByRole('button', {name: 'Save changes'});
    const rest = getComputedStyle(button).boxShadow;
    await userEvent.hover(button);
    await waitFor(() => expect(getComputedStyle(button).boxShadow).not.toBe(rest));
    await userEvent.pointer({keys: '[MouseLeft>]', target: button});
    await waitFor(() => expect(getComputedStyle(button).boxShadow).toBe(rest));
    await userEvent.pointer({keys: '[/MouseLeft]', target: button});
    await userEvent.unhover(button);
  },
};

/** Dev only: an icon-only button with no name warns once per mount, as Fab does (#230). */
// Intentionally unnamed: this story checks the missing-label warning. axe's button-name rule is off here only.
export const WarnsWhenIconOnlyUnnamed: Story = {
  args: {children: undefined, icon: <Icon name="add" />},
  parameters: {a11y: {config: {rules: [{id: 'button-name', enabled: false}]}}},
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  render: (args) => {
    const [n, setN] = React.useState(0);
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <Button {...args} />
        {/* Named, labelled and text buttons must not warn. */}
        <Button icon={<Icon name="add" />} accessibilityLabel="Add" />
        <Button icon={<Icon name="add" />} aria-label="Add item" />
        <Button onPress={() => setN(n + 1)}>{`Rerender ${n}`}</Button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const rerender = within(canvasElement).getByRole('button', {name: /Rerender/});
    await userEvent.click(rerender);
    await userEvent.click(rerender);
    const calls = (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('Button:'));
    await expect(calls).toHaveLength(1);
  },
};

/** Dev only: an empty-string label is no name, so an icon button with `''` as its child warns too (#300). */
// Intentionally unnamed: this story checks the missing-label warning. axe's button-name rule is off here only.
export const WarnsWhenLabelEmpty: Story = {
  args: {children: '', icon: <Icon name="add" />},
  parameters: {a11y: {config: {rules: [{id: 'button-name', enabled: false}]}}},
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  play: async () => {
    const calls = () => (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('Button:'));
    await waitFor(() => expect(calls()).toHaveLength(1));
  },
};

/** Dev only: under StrictMode, which renders twice, the missing-name warning still prints once (#300). */
// Intentionally unnamed: this story checks the missing-label warning. axe's button-name rule is off here only.
export const WarnsOnceUnderStrictMode: Story = {
  args: {children: undefined, icon: <Icon name="add" />},
  parameters: {a11y: {config: {rules: [{id: 'button-name', enabled: false}]}}},
  decorators: [(Story) => <React.StrictMode><Story /></React.StrictMode>],
  beforeEach: () => {
    const spy = spyOn(console, 'warn').mockImplementation(() => {});
    return () => spy.mockRestore();
  },
  play: async () => {
    const calls = () => (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('Button:'));
    await waitFor(() => expect(calls().length).toBeGreaterThan(0));
    await new Promise((r) => setTimeout(r, 100));
    await expect(calls()).toHaveLength(1);
  },
};

/** Under a theme with its own `typeface.plain` the label takes that family; the icon keeps Material Symbols. */
export const CustomTypeface: Story = {
  args: {icon: <Icon name="add" />, children: 'Add item'},
  decorators: [(Story) => (
    <ThemeContext.Provider value={{...FALLBACK_THEME, typeface: {...FALLBACK_THEME.typeface, plain: 'Acme Sans'}} as any}>
      <Story />
    </ThemeContext.Provider>
  )],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(getComputedStyle(c.getByText('Add item')).fontFamily).toContain('Acme Sans');
    await expect(getComputedStyle(c.getByText('add')).fontFamily).toContain('Material Symbols');
  },
};

/** `maxSlop` caps how far the invisible target reaches past each side: at a 96dp minimum the target would reach 28dp
 * above and below the 40dp button, and the cap holds the top at 6dp while the bottom stays free. */
export const MaxSlop: Story = {
  args: {minTarget: 96, maxSlop: {top: 6}},
  play: async ({canvasElement}) => {
    const m = expectHitTarget(await within(canvasElement).findByRole('button', {name: 'Save changes'}), {height: 40, width: 48});
    await expect(m.reach.top).toBeGreaterThanOrEqual(5);
    await expect(m.reach.top).toBeLessThanOrEqual(7);
    await expect(m.reach.bottom).toBeGreaterThanOrEqual(27);
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the button. */
export const StateLayersFilled: Story = {
  args: {variant: 'filled'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the button. */
export const StateLayersTonal: Story = {
  args: {variant: 'tonal'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the button. */
export const StateLayersOutlined: Story = {
  args: {variant: 'outlined'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: inside an ancestor that clips (overflow hidden), the ring falls back to an inset ring and is still readable and the only indicator. */
export const StateLayersClipped: Story = {
  render: (args) => (
    <View style={{overflow: 'hidden', alignSelf: 'flex-start'}}>
      <Button {...args} />
    </View>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    const host = canvasElement.querySelector<HTMLElement>('[role="button"]')!;
    await expectStateLayers(host);
    await userEvent.keyboard('{Shift}');
    host.focus();
    await waitFor(() => expect(host.querySelector('[data-focus-ring="inset"]')).not.toBeNull());
  },
};

/** Web: an ancestor with `clip-path: inset(0)` cuts an outward ring. A visible indicator must survive (inset ring or the browser outline). */
export const StateLayersClipPath: Story = {
  render: (args) => (
    <View style={{alignSelf: 'flex-start', clipPath: 'inset(0)'} as object}>
      <Button {...args} />
    </View>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: `contain: paint` clips to the padding box like overflow hidden. */
export const StateLayersContainPaint: Story = {
  render: (args) => (
    <View style={{alignSelf: 'flex-start', contain: 'paint'} as object}>
      <Button {...args} />
    </View>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: a ScrollView hugging the button clips the outward ring too. */
export const StateLayersInScrollView: Story = {
  render: (args) => (
    <ScrollView style={{alignSelf: 'flex-start', flexGrow: 0}}>
      <Button {...args} />
    </ScrollView>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/* Containers that could clip or distort the outward ring. The rule is conservative: the ring is not trusted outward, and the
   browser outline stays on, so at least one indicator is visible whatever the container does. */
const wrapped = (style: object, rawCss: Record<string, string> = {}): Story => ({
  render: (args) => (
    /* `rawCss` is for values react-native-web's style objects cannot carry (an elliptical `10px / 200px` radius). */
    <View ref={(n: any) => { if (n?.style) for (const [k, v] of Object.entries(rawCss)) n.style.setProperty(k, v); }} style={{alignSelf: 'flex-start', ...style} as object}>
      <Button {...args} />
    </View>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    const host = canvasElement.querySelector<HTMLElement>('[role="button"]')!;
    await expectStateLayers(host);
    await expectOutlineKept(host);
  },
});

/** overflow hidden with a 6px border: overflow clips at the padding box, so the ring would be cut even though the border box is big enough. */
export const StateLayersBorderedClip: Story = wrapped({overflow: 'hidden', borderWidth: 6, borderStyle: 'solid', borderColor: 'transparent'});
/** clip-path inset(6px) with 7px padding: almost the whole outward ring is cut. */
export const StateLayersClipPathInset6: Story = wrapped({clipPath: 'inset(6px)', padding: 7});
/** clip-path inset(12px) with a flush host: even the host's own edge is cut. */
export const StateLayersClipPathInset12: Story = wrapped({clipPath: 'inset(12px)'});
/** CSS zoom 2 (the text-scale toolbar) with overflow hidden: rects are scaled, the ring extent is not. */
export const StateLayersZoomed: Story = wrapped({zoom: 2, overflow: 'hidden', padding: 3});
/** A scaled ancestor distorts every measurement taken in layout pixels. */
export const StateLayersScaled: Story = wrapped({transform: [{scale: 2}], transformOrigin: 'top left', padding: 4});
/** The surface behind the ring is a gradient, so its colour cannot be sampled: the outline stays. */
export const StateLayersOverGradient: Story = wrapped({backgroundImage: 'linear-gradient(90deg, #ffffff, #000000)', padding: 8});

/* Radius the old parser misread. `parseFloat('50%')` is 50 (px), so a 300x300 circle clip looked like a 50px arc and a host at 38px
   'fit' while the circle cut the ring's corners. An elliptical radius `10px / 200px` computes to `10px 200px`, and only the 10 was read. */
/** overflow hidden on a 300x300 box with border-radius 50% and the host 38px in: the circle cuts the ring corners. */
export const StateLayersPercentRadiusClip: Story = wrapped({width: 300, height: 300, borderRadius: '50%', overflow: 'hidden', padding: 38});
/** An elliptical radius: 10px across, 200px down. */
export const StateLayersEllipticalRadiusClip: Story = wrapped({width: 300, height: 300, overflow: 'hidden', padding: 10}, {'border-radius': '10px / 200px'});
/* A rotated or skewed ancestor distorts every rect the check reads. These must stay conservative whatever the angle: 180deg and a 1deg
   skew leave the host's size within 1%, so the size check alone would not catch them. */
/** rotate 15deg. */
export const StateLayersRotated: Story = wrapped({transform: [{rotate: '15deg'}], padding: 12});
/** rotate 180deg: the bounding box is unchanged, only the transform says it is distorted. */
export const StateLayersRotated180: Story = wrapped({transform: [{rotate: '180deg'}], padding: 12});
/** skewX 1deg: the host's box grows by under 1%. */
export const StateLayersSkewed: Story = wrapped({transform: [{skewX: '1deg'}], padding: 12});
/** A mask hides part of the ring without any overflow, clip-path or transform. */
export const StateLayersMasked: Story = wrapped({maskImage: 'linear-gradient(90deg, black 50%, transparent 100%)', padding: 12});
/** The ring fits at focus, then the nearest scrollable ancestor scrolls so the host's top sits 3px under the clip edge: the decision is
 *  taken again, so the browser outline comes back (or the ring goes inset). Never zero indicators. */
export const FocusRingAfterScroll: Story = {
  render: (args) => (
    <View style={{height: 160, width: 320, overflow: 'auto'} as object}>
      <View style={{paddingTop: 30, paddingBottom: 400, paddingHorizontal: 30, alignItems: 'flex-start'}}>
        <Button {...args} />
      </View>
    </View>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    const host = canvasElement.querySelector<HTMLElement>('[role="button"]')!;
    let scroller: HTMLElement | null = host.parentElement;
    while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
    if (!scroller) throw new Error('FocusRingAfterScroll: no scrollable ancestor');
    scroller.scrollTop = 0;
    /* #225: Tab from a fresh page reaches the button inside the scroller, with a visible indicator. */
    await expectTabOrder(canvasElement, [host]);
    host.blur();
    await userEvent.keyboard('{Shift}');
    host.focus({preventScroll: true});
    await waitFor(() => expect(host.querySelector('[data-focus-ring]')?.getAttribute('data-focus-ring')).toBe('outer-visible'));
    scroller.scrollTop = 28; // the host sits at y=30 and the ring reaches 5 above it: its top edge is now 3px above the clip
    const ring = host.querySelector('[data-focus-ring]')!;
    await waitFor(() => expect(ring.getAttribute('data-focus-ring')).not.toBe('outer-visible'));
    const hs = getComputedStyle(host);
    await expect(hs.outlineStyle !== 'none' && parseFloat(hs.outlineWidth) > 0).toBe(true);
    host.blur();
  },
};
/** An `overflow: hidden` ancestor scrolled by script cuts the ring too: the decision is taken again (#135). */
export const FocusRingAfterScriptScroll: Story = {
  tags: ['!autodocs'],
  render: (args) => (
    <View testID="scripted" style={{height: 160, width: 320, overflow: 'hidden'}}>
      <View style={{paddingTop: 30, paddingBottom: 400, paddingHorizontal: 30, alignItems: 'flex-start', flexShrink: 0}}>
        <Button {...args} />
      </View>
    </View>
  ),
  play: async ({canvasElement}) => {
    const scroller = within(canvasElement).getByTestId('scripted');
    const host = within(canvasElement).getByRole('button');
    await userEvent.keyboard('{Shift}');
    host.focus({preventScroll: true});
    await waitFor(() => expect(host.querySelector('[data-focus-ring]')?.getAttribute('data-focus-ring')).toBe('outer-visible'));
    scroller.scrollTop = 28;
    await waitFor(() => expect(host.querySelector('[data-focus-ring]')!.getAttribute('data-focus-ring')).not.toBe('outer-visible'));
    host.blur();
  },
};
/** A scroller inside a shadow root: its scroll never reaches `window`, so the ring listens on the shadow root (#135). */
export const FocusRingScrollInShadowRoot: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  render: () => <ShadowScroller />,
  play: async ({canvasElement}) => {
    const root = () => canvasElement.querySelector<HTMLElement>('[data-testid="shadow-host"]')!.shadowRoot!;
    await waitFor(() => expect(root()?.querySelector('[role="button"]')).toBeTruthy());
    const host = root().querySelector<HTMLElement>('[role="button"]')!;
    const scroller = root().querySelector<HTMLElement>('[data-testid="shadow-scroller"]')!;
    await userEvent.keyboard('{Shift}');
    host.focus({preventScroll: true});
    await waitFor(() => expect(host.querySelector('[data-focus-ring]')?.getAttribute('data-focus-ring')).toBe('outer-visible'));
    scroller.scrollTop = 28;
    await waitFor(() => expect(host.querySelector('[data-focus-ring]')!.getAttribute('data-focus-ring')).not.toBe('outer-visible'));
    host.blur();
  },
};
function ShadowScroller() {
  const [root, setRoot] = React.useState<ShadowRoot | null>(null);
  const attach = React.useCallback((el: unknown) => {
    const node = el as HTMLElement | null;
    if (!node) return;
    const shadow = node.shadowRoot ?? node.attachShadow({mode: 'open'});
    /* react-native-web writes its rules into the document, which a shadow root does not see. */
    const sheet = new CSSStyleSheet();
    sheet.replaceSync([...document.styleSheets].flatMap((s) => [...s.cssRules].map((r) => r.cssText)).filter((r) => !r.startsWith('@import')).join('\n'));
    shadow.adoptedStyleSheets = [sheet];
    setRoot(shadow);
  }, []);
  return (
    <View testID="shadow-host" ref={attach as never}>
      {root ? createPortal(
        <View testID="shadow-scroller" style={{height: 160, width: 320, overflow: 'auto'} as object}>
          <View style={{paddingTop: 30, paddingBottom: 400, paddingHorizontal: 30, alignItems: 'flex-start', flexShrink: 0}}>
            <Button>Inside a shadow root</Button>
          </View>
        </View>, root as unknown as Element) : null}
    </View>
  );
}
/** A named element makes `document.host` truthy, which is not a shadow root's host (#530). */
export const FocusRingWithNamedHost: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  render: (args) => (
    <View style={{padding: 40, alignItems: 'flex-start'}}>
      {/* An iframe, not an image: a walk that follows it throws, where an image would loop for ever and hang the run. */}
      <iframe name="host" title="Named host" hidden />
      <Button {...args} />
    </View>
  ),
  play: async ({canvasElement}) => {
    const host = within(canvasElement).getByRole('button');
    await userEvent.tab();
    await waitFor(() => expect(host.querySelector('[data-focus-ring]')?.getAttribute('data-focus-ring')).toBe('outer-visible'));
    host.blur();
  },
};
/** A background image under the ring cannot be read for contrast: the mode is `unknown` and the browser outline stays (#126). */
export const FocusRingOverImage: Story = {
  tags: ['!autodocs'],
  render: (args) => (
    <View style={{padding: 40, alignItems: 'flex-start', backgroundImage: 'linear-gradient(transparent, transparent)'} as object}>
      <Button {...args} />
    </View>
  ),
  play: async ({canvasElement}) => {
    const host = within(canvasElement).getByRole('button');
    await userEvent.tab();
    await waitFor(() => expect(host.querySelector('[data-focus-ring]')?.getAttribute('data-focus-ring')).toBe('unknown'));
    await expect(getComputedStyle(host).outlineStyle).not.toBe('none');
    host.blur();
  },
};
/** The legacy `clip` property (position absolute) cuts the ring at the rect. */
export const StateLayersLegacyClip: Story = wrapped({position: 'absolute', top: 40, left: 40, padding: 12, clip: 'rect(0px, 1000px, 1000px, 0px)'});

const SIZES = ['xs', 's', 'm', 'l', 'xl'] as const;

/** Each size takes the whole type-scale role: xs and s labelLarge, m titleMedium, l headlineSmall, xl headlineLarge (#354). */
export const LabelTypeScale: Story = {
  argTypes: {size: {control: false}},
  render: (args) => (
    <View style={{gap: 12}}>
      {SIZES.map((size) => <Button key={size} {...args} size={size}>{`Label ${size}`}</Button>)}
    </View>
  ),
  play: async ({canvasElement}) => {
    const {labelLarge, titleMedium, headlineSmall, headlineLarge} = FALLBACK_THEME.typescale;
    const roles = {xs: labelLarge, s: labelLarge, m: titleMedium, l: headlineSmall, xl: headlineLarge};
    for (const size of SIZES) {
      const s = getComputedStyle(within(canvasElement).getByText(`Label ${size}`));
      const role = roles[size] as {fontSize: number; lineHeight: number; fontWeight: string; letterSpacing?: number};
      await expect([s.fontSize, s.lineHeight, s.fontWeight, s.letterSpacing], size)
        .toEqual([`${role.fontSize}px`, `${role.lineHeight}px`, role.fontWeight, role.letterSpacing ? `${role.letterSpacing}px` : 'normal']);
    }
  },
};

/** At every size a label that does not fit wraps inside the button, and larger text makes the button taller instead of
 *  spilling out of it. The minimum heights stay the M3 ones. */
export const GrowsWithText: Story = {
  argTypes: {size: {control: false}},
  render: (args) => (
    <View style={{gap: 12, width: 300}}>
      {SIZES.map((size) => <Button key={size} {...args} size={size}>{`Save every change now ${size}`}</Button>)}
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const heights = {xs: 32, s: 40, m: 56, l: 96, xl: 136};
    for (const size of SIZES) {
      const name = `Save every change now ${size}`;
      const button = await c.findByRole('button', {name});
      await expect(button.getBoundingClientRect().width, `${size} stays in its container`).toBeLessThanOrEqual(300.5);
      await expectGrowsWithText(button, c.getByText(name), heights[size]);
    }
  },
};

const all = (r: number) => [r, r, r, r];
const SHAPE_SIZES = ['xs', 's', 'm', 'l', 'xl'] as const;
/** M3 `ContainerShapeSquare` and `PressedContainerShape`. */
const SQUARE = {xs: 12, s: 12, m: 16, l: 28, xl: 28};
const PRESSED = {xs: 8, s: 8, m: 12, l: 16, xl: 16};

/** At every size both shapes rest on their own corner and tighten to the same M3 one while pressed, with the press layer
 *  following (#354). Press a button to see it. */
export const Shapes: Story = {
  argTypes: {size: {control: false}, shape: {control: false}},
  render: (args) => (
    <View style={{gap: 12}}>
      {SHAPE_SIZES.map((size) => (
        <View key={size} style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
          {(['round', 'square'] as const).map((shape) => <Button key={shape} {...args} size={size} shape={shape}>{`${shape} ${size}`}</Button>)}
        </View>
      ))}
    </View>
  ),
  play: async ({canvas}) => {
    for (const size of SHAPE_SIZES) {
      for (const shape of ['round', 'square'] as const) {
        const button = await canvas.findByRole('button', {name: `${shape} ${size}`});
        const rest = all(shape === 'round' ? 9999 : SQUARE[size]);
        await expect(radiiOf(button), `${shape} ${size} at rest`).toEqual(rest);
        await whilePressed(button, async () => {
          await waitFor(() => expect(radiiOf(button), `${shape} ${size} pressed`).toEqual(all(PRESSED[size])));
          await expect(radiiOf(findStateLayers(button)[0]!), `${shape} ${size} press layer`).toEqual(all(PRESSED[size]));
        });
        await waitFor(() => expect(radiiOf(button), `${shape} ${size} released`).toEqual(rest));
      }
    }
  },
};

/** The press moves on `standardFastSpatial`, and from the real half height: a quarter of the way in, a button made taller by
 *  its wrapped label is between that and its square corner, not near 9999. */
export const PressStartsFromHalfHeight: Story = {
  args: {children: 'Continue with your organisation account'},
  render: (args) => <View style={{width: 180}}><Button {...args} /></View>,
  play: async ({canvas}) => {
    const button = await canvas.findByRole('button');
    const height = button.offsetHeight;
    await expect(height).toBeGreaterThan(44);
    const hold = holdSprings(Animated, 0.25);
    try {
      await whilePressed(button, async () => {
        await waitFor(() => expect(radiiOf(button)[0]).toBeCloseTo((12 + height / 2) / 2, 1));
        await expect(hold.configs[0]).toMatchObject({stiffness: FALLBACK_THEME.motion.spring.standardFastSpatial.stiffness, useNativeDriver: false});
      });
    } finally {
      hold.restore();
    }
  },
};

/** Under reduced motion the corner jumps: the radii are the same and no spring runs. */
export const ReducedMotion: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvas}) => {
    const button = await canvas.findByRole('button', {name: 'Save changes'});
    const probe = countAnimated(Animated);
    try {
      await whilePressed(button, async () => { await waitFor(() => expect(radiiOf(button)).toEqual(all(8))); });
      await waitFor(() => expect(radiiOf(button)).toEqual(all(9999)));
      await expect(probe.calls.spring).toBe(0);
    } finally {
      probe.restore();
    }
  },
};

/** A corner set in `style` stays put through the press while the others move, and a caller that sets the radius keeps it. */
export const StyleCornersWin: Story = {
  render: (args) => (
    <View style={{gap: 12}}>
      <Button {...args} style={{borderTopEndRadius: 4}}>One corner</Button>
      <Button {...args} style={{borderRadius: 6}}>Every corner</Button>
    </View>
  ),
  play: async ({canvas}) => {
    for (const [name, radii] of [['One corner', [8, 4, 8, 8]], ['Every corner', all(6)]] as const) {
      const button = await canvas.findByRole('button', {name});
      await whilePressed(button, async () => {
        await waitFor(() => expect(findStateLayers(button).length).toBeGreaterThan(0));
        await waitFor(() => expect(radiiOf(button), name).toEqual(radii));
        await expect(radiiOf(findStateLayers(button)[0]!), `${name}, press layer`).toEqual(radii);
      });
    }
  },
};

/** The disabled fill, the disabled outline and the focus ring take the square corner too. */
export const SquareLayers: Story = {
  args: {shape: 'square', size: 'm'},
  argTypes: {disabled: {control: false}, variant: {control: false}},
  render: (args) => (
    <View style={{gap: 12, padding: 16}}>
      <Button {...args}>Enabled</Button>
      <Button {...args} disabled>Filled</Button>
      <Button {...args} disabled variant="outlined">Outlined</Button>
    </View>
  ),
  play: async ({canvas}) => {
    for (const name of ['Filled', 'Outlined']) {
      const layer = (await canvas.findByRole('button', {name})).firstElementChild as HTMLElement;
      await expect(radiiOf(layer), name).toEqual(all(16));
    }
    await userEvent.tab();
    const button = canvas.getByRole('button', {name: 'Enabled'});
    await expect(button).toHaveFocus();
    await waitFor(() => expect(radiiOf(button.querySelector<HTMLElement>('[data-focus-ring]')!)).toEqual(all(21)));
  },
};

/** `l` and `xl` labels are headline roles, so they take `typeface.brand`; `s` is a label role and keeps `plain` (#357). */
export const BrandTypeface: Story = {
  decorators: [(Story) => (
    <ThemeContext.Provider value={{...FALLBACK_THEME, typeface: {...FALLBACK_THEME.typeface, brand: 'Acme Display', plain: 'Acme Sans'}} as any}>
      <Story />
    </ThemeContext.Provider>
  )],
  argTypes: {size: {control: false}, children: {control: false}},
  render: (args) => (
    <View style={{gap: 16, alignItems: 'flex-start'}}>
      <Button {...args} size="s">Small</Button>
      <Button {...args} size="xl">Extra large</Button>
    </View>
  ),
  play: async ({canvas}) => {
    await expect(getComputedStyle(canvas.getByText('Extra large')).fontFamily).toContain('Acme Display');
    await expect(getComputedStyle(canvas.getByText('Small')).fontFamily).toContain('Acme Sans');
  },
};
