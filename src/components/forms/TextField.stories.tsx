import React from 'react';
import {Animated, View, Text} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {TextField} from './TextField';
import {Icon} from '../core/Icon';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {asIOS} from '../../testing/asIOS';
import {expectLabelLayout} from '../../testing/expectLabelLayout';
import {ThemeContext, FALLBACK_THEME, useTheme} from '../../theme/ThemeContext';
import {ToggleButton} from '../expressive/ToggleButton';
import {TextScaleContext} from '../TouchTarget';
import {expectLabelCrossfade, expectLabelFlight, expectLabelInsideField, fieldLabel} from '../../testing/labelFlight';
import {holdSprings} from '../../testing/holdSprings';
import {rtlDirAndFlag, rtlDirOnly} from '../../testing/rtlFrames';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {useReducedMotion} from '../../rn';
import {hydrate, mount} from '../../testing/hydrate';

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
    keyboardType: {control: 'select', options: ['default', 'email-address', 'numeric', 'number-pad', 'decimal-pad', 'phone-pad', 'url']},
    autoCapitalize: {control: 'select', options: ['none', 'sentences', 'words', 'characters']},
    returnKeyType: {control: 'select', options: ['done', 'go', 'next', 'search', 'send']},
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

const FLIGHTS: Record<string, Partial<React.ComponentProps<typeof TextField>>> = {
  Filled: {variant: 'filled'},
  Outlined: {variant: 'outlined'},
  'Filled icon': {variant: 'filled', leading: <Icon name="search" />},
  'Outlined icon': {variant: 'outlined', leading: <Icon name="search" />},
  'Filled lines': {variant: 'filled', multiline: true},
  'Outlined lines': {variant: 'outlined', multiline: true},
};
/* Each field beside a twin that mounts with a value: its label is up from the start, so it shows where the flight must end. */
function Flights({prefix = ''}: {prefix?: string}) {
  return (
    <View style={{gap: 24, width: 320}}>
      {Object.entries(FLIGHTS).map(([name, props]) => (
        <View key={name} style={{gap: 24}}>
          <TextField {...props} label={prefix + name} />
          <TextField {...props} label={`${prefix}${name} twin`} value="Jane" />
        </View>
      ))}
    </View>
  );
}
/**
 * The label travels between its two places on one spring that drives a transform. Held (see `holdSprings`), it starts
 * exactly where it was, and it ends where the label of a field that mounted with a value is, with and without a leading
 * icon and on several lines.
 */
export const LabelTravels: Story = {
  parameters: {controls: {disable: true}},
  render: () => <Flights />,
  play: async ({canvasElement, step}) => {
    for (const name of Object.keys(FLIGHTS)) await step(name, () => expectLabelFlight(canvasElement, name, `${name} twin`));
  },
};
/* An invisible right-to-left mark: the browser reads the English label as right-to-left text, so it starts on the right. */
const RLM = '\u200F';
/** Right to left through `dir` only: the label scales from the right edge and moves to the icon's side. */
export const LabelTravelsRtl: Story = {
  ...LabelTravels,
  decorators: [rtlDirOnly],
  render: () => <Flights prefix={RLM} />,
  play: async ({canvasElement, step}) => {
    for (const name of Object.keys(FLIGHTS)) await step(name, () => expectLabelFlight(canvasElement, RLM + name, `${RLM}${name} twin`));
  },
};
/** Right to left with the React Native flag set too. */
export const LabelTravelsRtlFlag: Story = {...LabelTravelsRtl, tags: ['!autodocs'], decorators: [rtlDirAndFlag]};
/** An English label in a right-to-left page: the browser draws it from the left of the box, so it scales from there. */
export const LabelTravelsEnglishInRtl: Story = {
  ...LabelTravels,
  tags: ['!autodocs'],
  decorators: [rtlDirOnly],
  play: async ({canvasElement, step}) => {
    for (const name of Object.keys(FLIGHTS)) await step(name, () => expectLabelFlight(canvasElement, name, `${name} twin`));
  },
};
export const LabelTravelsTextScale2x: Story = {...LabelTravels, globals: {textScale: '2'}};
/** A theme with its own body type: the scale follows the ratio of the two sizes. */
export const LabelTravelsThemeType: Story = {...LabelTravels, tags: ['!autodocs'], decorators: [(Story) => <BigBodyType><Story /></BigBodyType>]};

/* The fields of `FLIGHTS` in a column that their label does not fit, each beside its twin. */
const longFlights = (prefix: string): Pick<Story, 'render' | 'play'> => ({
  render: () => (
    <View style={{gap: 24, width: 220}}>
      {Object.entries(FLIGHTS).map(([name, props]) => (
        <View key={name} testID={name} style={{gap: 24}}>
          <TextField {...props} label={`${prefix}${name}, ${LONG}`} />
          <TextField {...props} label={`${prefix}${name} twin, ${LONG}`} value="Jane" />
        </View>
      ))}
    </View>
  ),
  play: async ({canvasElement, step}) => {
    for (const name of Object.keys(FLIGHTS)) {
      const [label, twin] = [`${prefix}${name}, ${LONG}`, `${prefix}${name} twin, ${LONG}`];
      await step(`${name}: inside its field`, () => expectLabelInsideField(canvasElement, label, within(canvasElement).getByTestId(name)));
      await step(`${name}: ends where it did`, () => expectLabelFlight(canvasElement, label, twin));
    }
  },
});
/** A label longer than its field is drawn larger than it is laid out on its way up: what would pass the end of the field is cut, and it ends truncated in place. */
export const LongLabelTravels: Story = {...LabelTravels, ...longFlights('')};
export const LongLabelTravelsRtl: Story = {...LongLabelTravels, ...longFlights(RLM), tags: ['!autodocs'], decorators: [rtlDirOnly]};

/** Reduced motion: the label does not travel, it crossfades between its two places while its colour fades. */
export const LabelReducedMotion: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => { await expectLabelCrossfade(canvasElement, 'Name'); },
};

/** A field that mounts with a value has its label up from the first frame. Focus then fades its colour and moves nothing. */
export const PrefilledLabelStaysPut: Story = {
  tags: ['!autodocs'],
  render: () => {
    const [shown, setShown] = React.useState(false);
    return <View style={{gap: 16}}><button type="button" onClick={() => setShown(true)}>Mount</button>{shown ? <TextField label="Name" value="Jane" /> : null}</View>;
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const hold = holdSprings(Animated);
    try {
      await userEvent.click(canvas.getByRole('button', {name: 'Mount'}));
      const input = await canvas.findByRole('textbox', {name: 'Name'});
      await expect(hold.targets).toEqual([]);
      await expectLabelLayout(canvasElement, 'Name', 'inside', 12, 16);
      const label = fieldLabel(canvasElement, 'Name');
      const [before, ink] = [label.getBoundingClientRect(), getComputedStyle(label).color];
      await userEvent.click(input);
      await waitFor(() => expect(hold.targets).toHaveLength(1)); // the colour, and nothing that moves
      await expect(getComputedStyle(label).color).toBe(ink);
      hold.release();
      await waitFor(() => expect(getComputedStyle(label).color).not.toBe(ink));
      await expect(label.getBoundingClientRect()).toEqual(before);
    } finally {
      hold.restore();
    }
  },
};

/**
 * Android and web: the live region is mounted with the field, empty and with no height, before any error text. The text
 * then arrives in that same node, so it is announced. The counter is outside it: typing announces nothing.
 */
export const LiveRegionMounted: Story = {
  tags: ['!autodocs'],
  render: () => {
    const [value, setValue] = React.useState('');
    return (
      <View style={{gap: 16}}>
        <TextField label="Code" value={value} onChangeText={setValue} error={value === 'x'} errorText="Use digits only" />
        <TextField label="Bio" value={value} maxLength={20} />
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const [code, bio] = [...canvasElement.querySelectorAll<HTMLElement>('[aria-live="polite"]')];
    await expect(code).toBeTruthy();
    await expect(code!.textContent).toBe('');
    const root = code!.parentElement!.parentElement!;
    await expect(root.getBoundingClientRect().height).toBe(56);
    await userEvent.type(within(canvasElement).getByRole('textbox', {name: 'Code'}), 'x');
    await waitFor(() => expect(code!.textContent).toBe('Use digits only'));
    await expect(canvasElement.querySelector('[aria-live="polite"]')).toBe(code);
    await expect(within(canvasElement).getByText('1/20')).toBeInTheDocument();
    await expect(bio!.textContent).toBe('');
  },
};

/** A `ref` in `inputProps` gets the input, and the field keeps its own: its clear button still gives the focus back. */
export const InputRef: Story = {
  tags: ['!autodocs'],
  render: () => {
    const input = React.useRef<{focus: () => void} | null>(null);
    const [value, setValue] = React.useState('Jane');
    return (
      <View style={{gap: 16}}>
        <TextField label="Name" value={value} onChangeText={setValue} clearable inputProps={{ref: input}} />
        <button type="button" onClick={() => input.current?.focus()}>Focus the field</button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {name: 'Focus the field'}));
    await expect(canvas.getByRole('textbox')).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', {name: 'Clear'}));
    await expect(canvas.getByRole('textbox')).toHaveValue('');
    await expect(canvas.getByRole('textbox')).toHaveFocus();
  },
};

const [attached, cleaned] = [fn(), fn()];
/** A callback `ref` in `inputProps` is attached once, not on every render, and the cleanup it returns runs when the field goes (never a call with `null`). */
export const InputCallbackRef: Story = {
  tags: ['!autodocs'],
  render: () => {
    const [value, setValue] = React.useState('');
    const [shown, setShown] = React.useState(true);
    const input = React.useCallback((node: unknown) => {
      attached(node && 'input');
      return () => { cleaned(); };
    }, []);
    return (
      <View style={{gap: 16}}>
        {shown ? <TextField label="Name" value={value} onChangeText={setValue} inputProps={{ref: input}} /> : null}
        <button type="button" onClick={() => setShown(false)}>Remove the field</button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const before = [attached.mock.calls.length, cleaned.mock.calls.length];
    await userEvent.type(canvas.getByRole('textbox'), 'Jane');
    await expect([attached.mock.calls.length, cleaned.mock.calls.length]).toEqual(before);
    await userEvent.click(canvas.getByRole('button', {name: 'Remove the field'}));
    await expect(cleaned).toHaveBeenCalledTimes(attached.mock.calls.length);
    await expect(attached).not.toHaveBeenCalledWith(null);
  },
};

/** A callback `ref` may return something that is no cleanup, such as the node of an arrow function without braces: it is not called. */
export const InputRefReturnsNode: Story = {
  tags: ['!autodocs'],
  render: () => {
    const [value, setValue] = React.useState('');
    const [shown, setShown] = React.useState(true);
    const input = React.useRef<unknown>(null);
    return (
      <View style={{gap: 16}}>
        {shown ? <TextField label="Name" value={value} onChangeText={setValue} inputProps={{ref: (node: unknown) => (input.current = node)}} /> : null}
        <button type="button" onClick={() => setShown(false)}>Remove the field</button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('textbox'), 'Jane');
    await expect(canvas.getByRole('textbox')).toHaveValue('Jane');
    await userEvent.click(canvas.getByRole('button', {name: 'Remove the field'}));
    await expect(canvas.queryByRole('textbox')).toBeNull();
    await expect(canvas.getByRole('button', {name: 'Remove the field'})).toBeVisible();
  },
};

const NOTCHES = (['ltr', 'rtl'] as const).flatMap((page) => ['', RLM].flatMap((script) => [false, true].map((icon) => (
  {page, script, icon, name: `${script}Label${icon ? ' with icon' : ''} in ${page}`}))));
/**
 * The label of an outlined field cuts the outline behind its text and 4dp a side, no more, at rest, floating, with an icon,
 * and when its script runs against the page (web). It stays on the side where its script starts, at rest and floating.
 */
export const NotchFitsLabel: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <View style={{gap: 24, width: 320}}>
      {NOTCHES.map(({page, icon, name}) => (
        <View key={name} {...({dir: page} as object)} style={{gap: 24}}>
          <TextField variant="outlined" label={name} leading={icon ? <Icon name="search" /> : undefined} />
          <TextField variant="outlined" label={`${name}, up`} value="Jane" leading={icon ? <Icon name="search" /> : undefined} />
        </View>
      ))}
    </View>
  ),
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    /* From the edge where the script starts: the text, and the box of the input that it is placed in. */
    const inset = (name: string, rtl: boolean) => {
      const range = document.createRange();
      range.selectNodeContents(fieldLabel(canvasElement, name));
      const [text, box] = [range, canvas.getByRole('textbox', {name}).parentElement!].map((x) => x.getBoundingClientRect());
      return rtl ? box!.right - text!.right : text!.left - box!.left;
    };
    for (const {page, script, icon, name} of NOTCHES) {
      await step(name, async () => {
        const rtl = script === RLM;
        await expect(Math.abs(inset(name, rtl)), 'the resting label is at the start of its script').toBeLessThanOrEqual(0.6);
        const label = fieldLabel(canvasElement, `${name}, up`);
        const range = document.createRange();
        range.selectNodeContents(label);
        const [text, patch] = [range.getBoundingClientRect(), label.getBoundingClientRect()];
        await expect(getComputedStyle(label).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
        await expect(Math.abs(text.left - 4 - patch.left), 'patch, left').toBeLessThanOrEqual(0.6);
        await expect(Math.abs(patch.right - text.right - 4), 'patch, right').toBeLessThanOrEqual(0.6);
        /* With the page the label moves out over the icon; against it there is no icon on that side, only the 4dp of the patch. */
        const at = rtl === (page === 'rtl') ? (icon ? -36 : 0) : 4;
        await expect(Math.abs(inset(`${name}, up`, rtl) - at), 'the floating label keeps its side').toBeLessThanOrEqual(0.6);
      });
    }
  },
};

/** Reduced motion draws the label twice (#407); a server cannot know the preference, so hydration must not mismatch. */
export const HydratesUnderReducedMotion: Story = {
  tags: ['!autodocs'],
  play: async () => {
    const field = <TextField label="Full name" />;
    const copies = (el: Element) => (el.textContent ?? '').split('Full name').length - 1;
    for (const reduced of [false, true]) {
      const page = await hydrate(field, reduced);
      try {
        await waitFor(() => expect(copies(page.container)).toBe(reduced ? 2 : 1));
        await expect(page.errors).toEqual([]);
      } finally {
        page.unmount();
      }
    }
  },
};

/** A client-only mount knows the preference from its first render, and follows it live. */
export const ReducedMotionOnClientMount: Story = {
  tags: ['!autodocs'],
  play: async () => {
    const seen: boolean[] = [];
    const Probe = () => {
      seen.push(useReducedMotion());
      return null;
    };
    const page = mount(<Probe />, true);
    try {
      await waitFor(() => expect(seen.length).toBeGreaterThan(0));
      await expect(seen).not.toContain(false);
      page.media.set(false);
      await waitFor(() => expect(seen.at(-1)).toBe(false));
    } finally {
      page.unmount();
    }
  },
};
