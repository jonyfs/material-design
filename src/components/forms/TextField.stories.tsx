import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {TextField} from './TextField';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Forms/TextField',
  component: TextField,
  tags: ['autodocs'],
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
