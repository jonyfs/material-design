import React from 'react';
import {View, Text} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {TextField} from './TextField';
import {Icon} from '../core/Icon';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {asIOS} from '../../testing/asIOS';
import {expectLabelLayout} from '../../testing/expectLabelLayout';
import {ThemeContext, FALLBACK_THEME, useTheme} from '../../theme/ThemeContext';
import {ToggleButton} from '../expressive/ToggleButton';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectStateLayers} from '../../testing/expectStateLayer';

const meta = {
  title: 'Forms/TextField',
  tags: ['autodocs'],
  component: TextField,
  parameters: {a11y: {test: 'error'}},

  args: {label: 'Name', variant: 'outlined', disabled: false, error: false, required: false, multiline: false, clearable: false, readOnly: false},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'outlined']},
    disabled: {control: 'boolean'},
    error: {control: 'boolean'},
    required: {control: 'boolean'},
    multiline: {control: 'boolean'},
    clearable: {control: 'boolean'},
    readOnly: {control: 'boolean'},
    secureTextEntry: {control: 'boolean'},
    maxLength: {control: 'number'},
  },
  render: (args) => {
    const [v, setV] = React.useState(args.value ?? '');
    React.useEffect(() => setV(args.value ?? ''), [args.value]);
    return <TextField {...args} value={v} onChangeText={setV} />;
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const WithPlaceholder: Story = {args: {placeholder: 'Jane Doe'}};
export const WithHelperText: Story = {args: {supporting: 'As shown on your ID'}};
export const Error: Story = {args: {error: true, errorText: 'Name is required'}};
export const Required: Story = {args: {required: true}};
export const Disabled: Story = {args: {disabled: true, value: 'Jane Doe'}};
export const ReadOnly: Story = {args: {readOnly: true, value: 'Jane Doe'}};
export const Clearable: Story = {args: {clearable: true, value: 'Clear me'}};
export const PrefixAndSuffix: Story = {args: {label: 'Amount', prefix: '$', suffix: 'USD', keyboardType: 'numeric'}};
export const WithIcons: Story = {args: {label: 'Search', leading: <Icon name="search" />, trailing: <Icon name="mic" />}};
export const Multiline: Story = {args: {label: 'Message', multiline: true, numberOfLines: 4, maxLength: 200}};
/** The browser's own focus outline must not draw a second box inside the field: the container's 3dp
 *  primary outline (outlined) or active indicator (filled) is the focus indication. Typing must not
 *  move or resize anything. */
function focusPlay(variant: 'outlined' | 'filled') {
  return async ({canvasElement, step}: any) => {
    const input = within(canvasElement).getByRole('textbox', {name: 'Name'}) as HTMLInputElement;
    const box = () => input.parentElement!.parentElement!.parentElement!.parentElement!;
    const indicator = () => [...box().querySelectorAll('div')].find((d) => {
      const cs = getComputedStyle(d);
      return variant === 'outlined' ? cs.borderTopWidth === '3px' : cs.height === '3px' && cs.position === 'absolute';
    });
    let before: DOMRect;
    await step('focus', async () => {
      before = box().getBoundingClientRect();
      await userEvent.click(input);
      await expect(input).toHaveFocus();
      await expect(getComputedStyle(input).outlineStyle).toBe('none');
      /* M3: the caret is primary (react-native-web ignores cursorColor). */
      await expect(getComputedStyle(input).caretColor).toBe(getComputedStyle(indicator()!)[variant === 'outlined' ? 'borderTopColor' : 'backgroundColor']);
    });
    await step('the container shows the 3dp indicator', async () => {
      await expect(indicator()).toBeTruthy();
    });
    await step('typing keeps the layout stable', async () => {
      await userEvent.type(input, 'Hello');
      const after = box().getBoundingClientRect();
      await expect(after.height).toBe(before.height);
      await expect(after.width).toBe(before.width);
      await expect(getComputedStyle(input).outlineStyle).toBe('none');
      await expect(indicator()).toBeTruthy();
    });
  };
}
export const FocusOutlined: Story = {args: {variant: 'outlined'}, play: focusPlay('outlined')};
export const FocusFilled: Story = {args: {variant: 'filled'}, play: focusPlay('filled')};
export const Password: Story = {args: {label: 'Password', secureTextEntry: true}};

const LONG = 'Name as it appears on your government-issued photo identification document';
/** A label and an error far longer than the field: the label truncates on one line, the error wraps. */
export const LongLabelAndError: Story = {
  args: {label: LONG, error: true, errorText: 'Enter the name exactly as printed on the document, including any middle names', value: 'Jane'},
  decorators: [(Story) => <View style={{width: 280}}><Story /></View>],
};
export const LongValueWithCounter: Story = {args: {label: 'Bio', value: 'A very long single line of text that keeps going past the width of the field', maxLength: 120, supporting: 'Shown on your public profile'}};
export const NarrowRequired: Story = {
  args: {label: 'Email address for receipts', required: true, supporting: 'We never share it'},
  decorators: [(Story) => <View style={{width: 220}}><Story /></View>],
};
export const RightToLeft: Story = {
  args: {label: 'Search', value: 'Query', leading: <Icon name="search" />, clearable: true, supporting: 'Mirrors in right-to-left'},
  decorators: [(Story) => <View {...({dir: 'rtl'} as object)} style={{direction: 'rtl'} as object}><Story /></View>],
};

const ACME = 'Acme Sans';
/** A consumer theme with its own plain typeface: the way a consumer supplies its web text face. */
const withTypeface = (Story: React.ComponentType) => (
  <ThemeContext.Provider value={{...FALLBACK_THEME, typeface: {...FALLBACK_THEME.typeface, plain: ACME}} as any}>
    <Story />
  </ThemeContext.Provider>
);

/** Text colour from the theme, so the caption stays readable in dark mode. */
function Caption({children}: {children: string}) {
  const {colors} = useTheme();
  return <Text style={{color: colors.onSurface, marginBottom: 8}}>{children}</Text>;
}

/** `TextField` and `ToggleButton` under a theme whose `typeface.plain` is not the shipped one. */
export const CustomTypeface: Story = {
  args: {label: 'Name', value: 'Jane Doe', supporting: 'As shown on your ID', maxLength: 40, prefix: '@'},
  decorators: [withTypeface],
  render: (args) => (
    <View style={{gap: 16}}>
      <TextField {...args} />
      <ToggleButton selected>Favorite</ToggleButton>
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    // The family reaches the DOM text nodes: the input, the floating label, and the toggle label.
    for (const el of [c.getByDisplayValue('Jane Doe'), c.getByText('Name'), c.getByText('Favorite')]) {
      await expect(getComputedStyle(el).fontFamily).toContain(ACME);
    }
  },
};

/** An outlined field on a container with its own background: the notch takes that colour. */
export const OnContainerBackground: Story = {
  args: {label: 'Name', value: 'Jane Doe'},
  decorators: [(Story) => {
    const {colors} = useTheme();
    return <View style={{backgroundColor: colors.secondaryContainer, padding: 24, borderRadius: 12}}><Story /></View>;
  }],
};

/** An outlined field on a transparent container: the notch falls back to the nearest opaque colour, then to the theme surface. */
export const OnNoContainerBackground: Story = {
  args: {label: 'Name', value: 'Jane Doe'},
  decorators: [(Story) => (
    <View style={{backgroundColor: 'transparent', padding: 24}}><Caption>No background behind the field</Caption><Story /></View>
  )],
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The clear button reaches 48dp; the 4dp cap per side keeps it out of the field's text, so 200% text stays at 48dp. Measured with real hit tests (web). */
export const HitTarget: Story = {
  args: {clearable: true, value: 'Clear me'},
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Clear'})), {height: 48, width: 48});
  },
};
/** Web: the clear button shows the shared StateLayer: hover 0.08, keyboard focus 0.10 with the ring, pressed 0.10. The value stays put so every check reaches the button. */
export const ClearButtonStateLayers: Story = {
  render: (args) => <TextField {...args} onChangeText={() => {}} />,
  args: {clearable: true, value: 'Clear me'},
  play: async ({canvasElement}) => {
    await expectStateLayers(within(canvasElement).getByRole('button', {name: 'Clear'}), {radius: 20, focusAfterClick: false});
  },
};

/** The same checks in dark mode: the ring is read against the dark surface and must still reach 3:1. */
export const ClearButtonStateLayersDark: Story = {...ClearButtonStateLayers, globals: {mode: 'dark'}};

export const HitTarget200: Story = {
  args: {clearable: true, value: 'Clear me'},
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Clear'})), {height: 48, width: 48});
  },
};

/* A theme whose body type differs from the defaults, so a field that hard-codes 16/12 is caught. */
function BigBodyType({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  const typescale = {...theme.typescale, bodyLarge: {...theme.typescale.bodyLarge, fontSize: 20, lineHeight: 28}, bodySmall: {...theme.typescale.bodySmall, fontSize: 14, lineHeight: 20}};
  return <ThemeContext.Provider value={{...theme, typescale} as any}>{children}</ThemeContext.Provider>;
}
/** The value and the supporting line take their size from the theme's type scale (bodyLarge, bodySmall), so a theme type change reaches every field (#234). */
export const ThemeTypeScale: Story = {
  args: {label: 'Name', value: 'Jane Doe', supporting: 'As shown on your ID', maxLength: 40},
  decorators: [(Story) => <BigBodyType><Story /></BigBodyType>],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const input = await c.findByRole('textbox');
    await expect(getComputedStyle(input).fontSize).toBe('20px');
    await expect(getComputedStyle(input).lineHeight).toBe('28px');
    const sup = c.getByText('As shown on your ID');
    await expect(getComputedStyle(sup).fontSize).toBe('14px');
    await expect(getComputedStyle(c.getByText('8/40')).fontSize).toBe('14px');
  },
};
/** A multiline field's starting height is its rows times the theme's bodyLarge line height (28 here), not 24 a row. */
export const ThemeTypeScaleMultiline: Story = {
  args: {label: 'Message', multiline: true, numberOfLines: 3},
  decorators: [(Story) => <BigBodyType><Story /></BigBodyType>],
  play: async ({canvasElement}) => {
    const input = await within(canvasElement).findByRole('textbox');
    await expect(getComputedStyle(input).minHeight).toBe('84px');
  },
};

/** The label takes bodyLarge at rest and bodySmall once it floats, and its place follows those line heights: centred on the value at rest, clear of it (filled) or centred on the outline (outlined) when floating. */
export const ThemeTypeScaleLabel: Story = {
  render: () => (
    <View style={{gap: 24}}>
      <TextField variant="filled" label="Filled at rest" />
      <TextField variant="outlined" label="Outlined at rest" />
      <TextField variant="filled" label="Filled floating" value="Jane" />
      <TextField variant="outlined" label="Outlined floating" value="Jane" />
    </View>
  ),
  decorators: [(Story) => <BigBodyType><Story /></BigBodyType>],
  play: async ({canvasElement}) => {
    await expectLabelLayout(canvasElement, 'Filled at rest', 'rest', 20, 28);
    await expectLabelLayout(canvasElement, 'Outlined at rest', 'rest', 20, 28);
    await expectLabelLayout(canvasElement, 'Filled floating', 'inside', 14, 20);
    await expectLabelLayout(canvasElement, 'Outlined floating', 'notch', 14, 20);
  },
};

/** The clear and error glyphs are drawn by `Icon`, which knows the native font name; a raw Text with the web family shows the word on device. */
export const GlyphsUseIcon: Story = {
  render: () => (
    <View style={{gap: 24}}>
      <TextField label="Clearable" value="Jane" clearable onChangeText={() => {}} />
      <TextField label="Invalid" value="Jane" error errorText="Enter a full name" />
      <Icon name="home" size={24} />
    </View>
  ),
  play: async ({canvasElement}) => {
    /* Compared with a real Icon: a raw Text differs in the box and alignment that only Icon sets. */
    const look = (glyph: string) => {
      const {display, textAlign, fontFamily, fontSize, width, height} = getComputedStyle(within(canvasElement).getByText(glyph));
      return {display, textAlign, fontFamily, fontSize, width, height};
    };
    for (const glyph of ['cancel', 'error']) await expect(look(glyph)).toEqual(look('home'));
  },
};

/** iOS has no live regions, so an error that appears is spoken there. One that is there from the start is not. */
export const ErrorSpokenOnIOS: Story = {
  tags: ['!autodocs'],
  render: () => {
    const [value, setValue] = React.useState('');
    return <TextField label="Code" value={value} onChangeText={setValue} supporting="Six digits" error={value === 'x'} errorText="Use digits only" />;
  },
  play: async ({canvasElement}) => {
    const input = within(canvasElement).getByRole('textbox');
    await asIOS(async (said) => {
      await userEvent.type(input, 'x');
      await waitFor(() => expect(said).toEqual(['Use digits only']));
      await userEvent.type(input, '1');
      await userEvent.type(input, '{Backspace}');
      await waitFor(() => expect(said).toEqual(['Use digits only', 'Use digits only']));
    });
  },
};
