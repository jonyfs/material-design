import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {TextField} from './TextField';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Forms/TextField',
  component: TextField,
  tags: ['autodocs'],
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
