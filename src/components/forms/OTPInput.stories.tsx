import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {OTPInput} from './OTPInput';

const meta = {
  title: 'Forms/OTPInput',
  component: OTPInput,
  tags: ['autodocs'],
  args: {length: 6, label: 'Verification code', alphanumeric: false, secure: false, error: false, disabled: false},
  argTypes: {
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
