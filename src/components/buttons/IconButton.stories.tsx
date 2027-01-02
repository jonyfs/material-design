import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {IconButton} from './IconButton';
import {Icon} from '../core/Icon';
import {Menu} from '../navigation/Menu';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectDeviceSlopMatchesWeb} from '../../testing/expectDeviceSlop';
import {expectOutlinedDisabledTones} from '../../testing/expectDisabledTones';
import {View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';

const meta = {
  title: 'Buttons/IconButton',
  tags: ['autodocs'],
  component: IconButton,
  args: {variant: 'standard', icon: <Icon name="favorite" />, accessibilityLabel: 'Add to favorites'},
  argTypes: {
    variant: {control: 'select', options: ['standard', 'filled', 'tonal', 'outlined']},
    disabled: {control: 'boolean'},
    selected: {control: 'boolean'},
    expanded: {control: 'boolean'},
    hasPopup: {control: 'select', options: [undefined, 'menu', 'listbox', 'dialog']},
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl', 40]},
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const Tonal: Story = {args: {variant: 'tonal'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const Disabled: Story = {args: {variant: 'filled', disabled: true}};
/** Web: a disabled outlined icon button keeps its root at full opacity, fades the icon once to 38%,
 *  and draws the outline in onSurface at 12% over exactly the button's border box (#230). */
export const OutlinedDisabled: Story = {
  args: {variant: 'outlined', disabled: true},
  play: async ({canvasElement}) => {
    await expectOutlinedDisabledTones(await within(canvasElement).findByRole('button', {name: 'Add to favorites'}));
  },
};
export const Selected: Story = {args: {variant: 'filled', selected: true}};

export const Toggle: Story = {
  args: {variant: 'tonal', selectedIcon: <Icon name="favorite" filled />},
  render: (args) => {
    const [selected, setSelected] = React.useState(false);
    return <IconButton {...args} selected={selected} onPress={() => setSelected((s) => !s)} />;
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The button reaches 48dp square, and 96dp tall at 200% text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Add to favorites'})), {height: 48, width: 48});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Add to favorites'})), {height: 96, width: 48});
  },
};

/** Web: a toggle publishes aria-pressed and a disabled button publishes aria-disabled. */
export const AriaState: Story = {
  args: {variant: 'filled', selected: true, disabled: true},
  play: async ({canvasElement}) => {
    const b = await within(canvasElement).findByRole('button', {name: 'Add to favorites'});
    await expect(b).toHaveAttribute('aria-pressed', 'true');
    await expect(b).toHaveAttribute('aria-disabled', 'true');
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the icon button. */
export const StateLayersFilled: Story = {
  args: {variant: 'filled'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the icon button. */
export const StateLayersTonal: Story = {
  args: {variant: 'tonal'}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/* Paints whatever colour IconButton hands it, so a play test can read the colour the icon really got. */
function ColorProbe({color, testID = 'color-probe'}: {color?: string; size?: number; testID?: string}) {
  return <View testID={testID} style={{width: 24, height: 24, backgroundColor: color}} />;
}

/** An icon that names its own colour keeps it: the variant tint only fills in a colour the caller left out. Selected uses the variant tint unless `selectedIcon` names its own colour; disabled is on-surface at 38%. */
export const CallerColor: Story = {
  args: {variant: 'filled'},
  render: (args) => {
    const {colors} = useTheme();
    return (
      <View style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}>
        <IconButton {...args} icon={<ColorProbe color={colors.tertiary} />} />
        <ColorProbe color={colors.tertiary} testID="reference" />
        <IconButton {...args} disabled accessibilityLabel="Disabled" icon={<ColorProbe color={colors.tertiary} testID="disabled-probe" />} />
        <ColorProbe color={colors.onSurface} testID="disabled-reference" />
        <IconButton {...args} selected accessibilityLabel="Selected" icon={<ColorProbe color={colors.primary} testID="selected-probe" />} />
        <ColorProbe color={colors.onPrimary} testID="selected-reference" />
        <IconButton {...args} selected accessibilityLabel="Selected custom" icon={<ColorProbe color={colors.primary} />} selectedIcon={<ColorProbe color={colors.tertiaryContainer} testID="selected-icon-probe" />} />
        <ColorProbe color={colors.tertiaryContainer} testID="selected-icon-reference" />
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const probe = await c.findByTestId('color-probe');
    const reference = getComputedStyle(c.getByTestId('reference')).backgroundColor;
    await expect(getComputedStyle(probe).backgroundColor).toBe(reference);
    const disabledReference = getComputedStyle(c.getByTestId('disabled-reference')).backgroundColor;
    await expect(getComputedStyle(c.getByTestId('disabled-probe')).backgroundColor).toBe(disabledReference);
    /* Selected swaps the container, so the unselected icon's colour would vanish on it: the variant tint wins... */
    const bg = (id: string) => getComputedStyle(c.getByTestId(id)).backgroundColor;
    await expect(bg('selected-probe')).toBe(bg('selected-reference'));
    /* ...unless the toggle names a colour on `selectedIcon`, which is kept. */
    await expect(bg('selected-icon-probe')).toBe(bg('selected-icon-reference'));
  },
};

/** Web: the state layer takes the glyph's resolved colour, so hovering a caller-coloured icon tints in that hue, not the variant's (#264). */
export const CallerColorStateLayer: Story = {
  args: {variant: 'standard'},
  render: (args) => {
    const {colors} = useTheme();
    return (
      <View style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}>
        <IconButton {...args} icon={<ColorProbe color={colors.tertiary} />} />
        <ColorProbe color={colors.tertiary} testID="reference" />
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const button = await c.findByRole('button', {name: 'Add to favorites'});
    const rgb = (v: string) => v.match(/\d+(\.\d+)?/g)!.slice(0, 3).join(',');
    const reference = rgb(getComputedStyle(c.getByTestId('reference')).backgroundColor);
    await userEvent.hover(button);
    try {
      await waitFor(() => expect(findStateLayers(button).length).toBeGreaterThan(0));
      for (const layer of findStateLayers(button)) await expect(rgb(getComputedStyle(layer).backgroundColor)).toBe(reference);
    } finally {
      await userEvent.unhover(button);
    }
  },
};

/** At 200% text the device `hitSlop` grows as the web target does, at every size. Below 40dp the sideways reach still
 *  makes 48dp, as the device had before (#353). */
export const DeviceTarget200: Story = {
  decorators: [atScale(2)],
  render: (args) => (
    <View style={{gap: 100}}>
      {[32, 40, 48, 64].map((size) => <IconButton key={size} {...args} size={size} accessibilityLabel={`${size}`} />)}
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const reach = async (size: number) => expectDeviceSlopMatchesWeb(await c.findByRole('button', {name: `${size}`}));
    await expect(await reach(32)).toEqual({top: 32, bottom: 32, left: 8, right: 8});
    await expect(await reach(40)).toEqual({top: 28, bottom: 28, left: 4, right: 4});
    await expect(await reach(48)).toEqual({top: 24, bottom: 24, left: 4, right: 4});
    await expect(await reach(64)).toEqual({top: 16, bottom: 16, left: 4, right: 4});
  },
};

/** The Button family's containers (32, 40, 56, 96 and 136dp) with M3's icon button icons. A number still sets any other size. */
export const TokenSizes: Story = {
  decorators: [atScale(1)],
  render: (args) => (
    <View style={{gap: 24, alignItems: 'flex-start'}}>
      {(['xs', 's', 'm', 'l', 'xl'] as const).map((size) => (
        <IconButton key={size} {...args} variant="tonal" size={size} accessibilityLabel={size} icon={<Icon name="favorite" />} />
      ))}
      <IconButton {...args} variant="tonal" size={48} accessibilityLabel="48" />
    </View>
  ),
  play: async ({canvas}) => {
    const want = {xs: [32, 20], s: [40, 24], m: [56, 24], l: [96, 32], xl: [136, 40], '48': [48, 29]};
    for (const [name, [box, icon]] of Object.entries(want)) {
      const button = await canvas.findByRole('button', {name});
      const glyph = button.querySelector('[dir="auto"]')!;
      await expect([button.offsetWidth, button.offsetHeight, parseFloat(getComputedStyle(glyph).fontSize)], name).toEqual([box, box, icon]);
    }
    expectHitTarget(canvas.getByRole('button', {name: 'xs'}), {height: 48, width: 48});
  },
};

/** A menu trigger: `hasPopup` says what it opens and `expanded` whether it is open. The caller wires both, as `Menu` has no anchor (#539). */
export const MenuTrigger: Story = {
  args: {icon: <Icon name="more_vert" />, accessibilityLabel: 'More', hasPopup: 'menu'},
  argTypes: {expanded: {control: false}},
  render: function Render(args) {
    const [open, setOpen] = React.useState(false);
    return (
      <View style={{minHeight: 160, alignItems: 'flex-start'}}>
        <IconButton {...args} expanded={open} onPress={() => setOpen((o) => !o)} />
        <Menu open={open} accessibilityLabel="More" options={[{key: 'edit', label: 'Edit'}]} onSelect={() => setOpen(false)} onDismiss={() => setOpen(false)} />
      </View>
    );
  },
  play: async ({canvas}) => {
    const button = await canvas.findByRole('button', {name: 'More'});
    await expect(button).toHaveAttribute('aria-haspopup', 'menu');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    await canvas.findByRole('menu');
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).toHaveAttribute('aria-haspopup', 'menu');
  },
};
/** An ordinary icon button publishes neither attribute. */
export const NoPopupState: Story = {
  play: async ({canvas}) => {
    const button = await canvas.findByRole('button', {name: 'Add to favorites'});
    await expect(button).not.toHaveAttribute('aria-expanded');
    await expect(button).not.toHaveAttribute('aria-haspopup');
  },
};
