import React from 'react';
import {expect, fn, userEvent, within} from 'storybook/test';
import {expectHitTarget, expectNoStolenPresses} from '../../testing/expectHitTarget';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {SearchBar} from './SearchBar';
import {Icon} from '../core/Icon';
import {IconButton} from '../buttons/IconButton';
import {Button} from '../buttons/Button';
import {View} from '../../rn';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';

const meta = {
  title: 'Expressive/SearchBar',
  tags: ['autodocs'],
  component: SearchBar,
  args: {placeholder: 'Search', disabled: false},
  argTypes: {disabled: {control: 'boolean'}, onChangeText: {action: 'changeText'}, onSubmit: {action: 'submit'}},
  render: (args) => {
    const [value, setValue] = React.useState(args.value ?? '');
    // Resync when the value control (or a story's args) changes, otherwise the control does nothing.
    React.useEffect(() => setValue(args.value ?? ''), [args.value]);
    return <SearchBar {...args} value={value} onChangeText={(t) => { setValue(t); args.onChangeText?.(t); }} />;
  },
} satisfies Meta<typeof SearchBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The browser's own focus outline must not draw a second box inside the field. */
export const NoBrowserFocusBox: Story = {
  play: async ({canvasElement, step}) => {
    const input = within(canvasElement).getAllByRole('textbox')[0] as HTMLInputElement;
    await step('focus and type', async () => {
      await userEvent.click(input);
      await userEvent.type(input, 'Hello');
      await expect(input).toHaveFocus();
    });
    await step('no browser outline on the input', async () => {
      await expect(getComputedStyle(input).outlineStyle).toBe('none');
    });
  },
};
export const WithText: Story = {args: {value: 'Material design'}};
export const WithLeadingAndTrailing: Story = {args: {leading: <Icon name="menu" />, trailing: <Icon name="mic" />, placeholder: 'Search your files'}};
export const Disabled: Story = {args: {disabled: true}};

/** The input takes its type from the theme's `bodyLarge` (22/32 here). */
export const ThemeTypeScaleInput: Story = {
  tags: ['!autodocs'],
  args: {value: 'Material design'},
  decorators: [(Story) => <LargeType><Story /></LargeType>],
  play: async ({canvasElement}) => {
    const input = getComputedStyle(within(canvasElement).getByRole('textbox'));
    await expect(input.fontSize).toBe('22px');
    await expect(input.lineHeight).toBe('32px');
  },
};

function LargeType({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  return <ThemeContext.Provider value={{...theme, typescale: {...theme.typescale, bodyLarge: {...theme.typescale.bodyLarge, fontSize: 22, lineHeight: 32}}}}>{children}</ThemeContext.Provider>;
}

const onMenu = fn();
const onVoice = fn();
/** Disabled reaches the slots: a menu button in `leading` and a voice button in `trailing` can be neither focused nor pressed. */
export const DisabledSlots: Story = {
  args: {
    disabled: true,
    leading: <IconButton icon={<Icon name="menu" />} accessibilityLabel="Open menu" onPress={onMenu} />,
    trailing: <IconButton icon={<Icon name="mic" />} accessibilityLabel="Voice search" onPress={onVoice} />,
  },
  play: async ({canvasElement}) => {
    onMenu.mockClear();
    onVoice.mockClear();
    const buttons = ['Open menu', 'Voice search'].map((name) => within(canvasElement).getByRole('button', {name, hidden: true}));
    for (const button of buttons) {
      /* inert takes it out of the tab order and the accessibility tree; pointer-events none stops a click */
      await expect(button.closest('[inert]')).not.toBeNull();
      await expect(getComputedStyle(button).pointerEvents).toBe('none');
    }
    const reached: Element[] = [];
    for (let i = 0; i < 4; i++) { await userEvent.tab(); if (document.activeElement) reached.push(document.activeElement); }
    await expect(reached.filter((el) => buttons.includes(el as HTMLElement))).toEqual([]);
    await expect(onMenu).not.toHaveBeenCalled();
    await expect(onVoice).not.toHaveBeenCalled();
  },
};

const atMount: boolean[] = [];
/* A parent's layout effect runs after its children's layout effects and before any passive one. */
function ReadAtMount({children}: {children: React.ReactNode}) {
  const ref = React.useRef<any>(null);
  React.useLayoutEffect(() => {
    atMount.splice(0, atMount.length, ...Array.from((ref.current as HTMLElement).querySelectorAll('[role="button"], button'), (b) => b.closest('[inert]') !== null));
  }, []);
  return <View ref={ref}>{children}</View>;
}
/** Mounted disabled, the slots are inert before the browser can paint or take a key: there is no focusable frame. */
export const DisabledSlotsAtMount: Story = {
  args: {...DisabledSlots.args, disabled: true},
  render: (args) => <ReadAtMount><SearchBar {...args} /></ReadAtMount>,
  play: async () => { await expect(atMount).toEqual([true, true]); },
};

/** Enabled, the same slots are ordinary buttons: focusable and pressable. */
export const EnabledSlots: Story = {
  args: {...DisabledSlots.args, disabled: false},
  play: async ({canvasElement}) => {
    onVoice.mockClear();
    const voice = within(canvasElement).getByRole('button', {name: 'Voice search'});
    await expect(voice.closest('[inert]')).toBeNull();
    await userEvent.click(voice);
    await expect(onVoice).toHaveBeenCalledTimes(1);
  },
};

/** Disabled, then enabled in place: the slots come back without a remount, and `inert` is removed from them. */
export const ReEnabledSlots: Story = {
  args: {...DisabledSlots.args, disabled: true},
  render: (args) => {
    const [disabled, setDisabled] = React.useState(!!args.disabled);
    // Resync when the disabled control changes, otherwise the control does nothing.
    React.useEffect(() => setDisabled(!!args.disabled), [args.disabled]);
    return (
      <View style={{gap: 8, alignItems: 'flex-start'}}>
        <SearchBar {...args} disabled={disabled} />
        <Button variant="outlined" onPress={() => setDisabled((d) => !d)}>{disabled ? 'Enable' : 'Disable'}</Button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    onVoice.mockClear();
    const canvas = within(canvasElement);
    const voice = canvas.getByRole('button', {name: 'Voice search', hidden: true});
    await expect(voice.closest('[inert]')).not.toBeNull();
    await userEvent.click(canvas.getByRole('button', {name: 'Enable'}));
    /* the same node: toggling never remounts the slot */
    await expect(canvas.getByRole('button', {name: 'Voice search'})).toBe(voice);
    await expect(voice.closest('[inert]')).toBeNull();
    await userEvent.click(voice);
    await expect(onVoice).toHaveBeenCalledTimes(1);
  },
};

/** Text scale 2x (toolbar global): the bar is 56dp at least and grows with the field instead of clipping it. */
export const TextScale2x: Story = {
  globals: {textScale: '2'},
  args: {value: 'Material design'},
  play: async ({canvasElement}) => {
    const field = within(canvasElement).getByRole('textbox');
    await expectGrowsWithText(field.parentElement as HTMLElement, field, 56);
  },
};

/** The clear button is drawn at 40dp and answers presses over 48dp, on the web too (hitSlop alone is ignored there). */
export const ClearButtonHitTarget: Story = {
  args: {value: 'Material design', onChangeText: fn(), trailing: <Icon name="mic" />},
  play: async ({canvasElement}) => {
    expectHitTarget(within(canvasElement).getByRole('button', {name: 'Clear search'}), {height: 48, width: 48});
    expectNoStolenPresses(canvasElement);
  },
};

/** Web: the clear button shows hover, keyboard focus with the ring, and pressed (light and dark). */
export const ClearButtonStateLayers: Story = {
  args: {value: 'Material design'},
  /* The value stays put when Clear is pressed, so the button is still there for the next check. */
  render: (args) => <SearchBar {...args} onChangeText={() => {}} />,
  play: async ({canvas}) => {
    await expectStateLayers(await canvas.findByRole('button', {name: 'Clear search'}), {radius: 20, focusAfterClick: false}); // a click hands the focus to the field
  },
};
export const ClearButtonStateLayersDark: Story = {...ClearButtonStateLayers, globals: {mode: 'dark'}};

function CaretTheme({children}: {children: React.ReactNode}) {
  const base = useTheme();
  return <ThemeContext.Provider value={{...base, colors: {...base.colors, primary: '#123456'}}}>{children}</ThemeContext.Provider>;
}

/** The caret is the primary colour on the web too, where react-native-web ignores `cursorColor`. */
export const PrimaryCaret: Story = {
  render: (args) => <CaretTheme><SearchBar {...args} /></CaretTheme>,
  play: async ({canvas}) => {
    const input = await canvas.findByRole('textbox');
    await expect(getComputedStyle(input).caretColor).toBe('rgb(18, 52, 86)');
  },
};
