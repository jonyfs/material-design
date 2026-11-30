import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {OTPInput} from './OTPInput';

const meta = {
  title: 'Forms/OTPInput',
  component: OTPInput,
  args: {length: 6, label: 'Verification code', alphanumeric: false, secure: false, error: false, disabled: false},
  argTypes: {
    variant: {control: 'select', options: ['cells', 'single']},
    length: {control: {type: 'range', min: 3, max: 8, step: 1}},
    alphanumeric: {control: 'boolean'},
    secure: {control: 'boolean'},
    error: {control: 'boolean'},
    disabled: {control: 'boolean'},
  },
  render: (args) => {
    const [code, setCode] = React.useState(args.value ?? '');
    React.useEffect(() => setCode(args.value ?? ''), [args.value]);
    return <OTPInput {...args} value={code} onChangeText={setCode} />;
  },
} satisfies Meta<typeof OTPInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const FourDigits: Story = {args: {length: 4}};
export const Alphanumeric: Story = {args: {alphanumeric: true}};
export const Secure: Story = {args: {secure: true, value: '1234'}};
export const Error: Story = {args: {error: true, errorText: 'The code is incorrect', value: '123456'}};
export const Disabled: Story = {args: {disabled: true}};
/** Eight cells in a 300dp column: the cells shrink and the error wraps, the page never scrolls sideways. */
export const NarrowEightCells: Story = {
  args: {length: 8, error: true, errorText: 'That code has expired. Request a new one and try again.', value: '1234'},
  decorators: [(Story) => <View style={{width: 300}}><Story /></View>],
};
/** One visible field (variant single): paste a whole code or let a password manager fill it. */
export const SingleField: Story = {args: {variant: 'single'}};
export const SingleFieldError: Story = {args: {variant: 'single', error: true, errorText: 'The code is incorrect', value: '123456'}};
export const SingleAlphanumericSecure: Story = {args: {variant: 'single', alphanumeric: true, secure: true, length: 8}};
