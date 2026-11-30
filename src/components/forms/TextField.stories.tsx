import React from 'react';
import {View, Text} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {TextField} from './TextField';
import {Icon} from '../core/Icon';
import {expect, within} from 'storybook/test';
import {ThemeContext, FALLBACK_THEME, useTheme} from '../../theme/ThemeContext';
import {ToggleButton} from '../expressive/ToggleButton';

const meta = {
  title: 'Forms/TextField',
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

export const Outlined: Story = {};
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
