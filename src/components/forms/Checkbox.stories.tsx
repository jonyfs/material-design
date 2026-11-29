import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Checkbox} from './Checkbox';

const meta = {
  title: 'Forms/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  args: {checked: false, indeterminate: false, disabled: false, error: false, accessibilityLabel: 'Accept terms'},
  argTypes: {checked: {control: 'boolean'}, indeterminate: {control: 'boolean'}, disabled: {control: 'boolean'}, error: {control: 'boolean'}},
  render: (args) => {
    const [c, setC] = React.useState(!!args.checked);
    const [ind, setInd] = React.useState(!!args.indeterminate);
    React.useEffect(() => setC(!!args.checked), [args.checked]);
    React.useEffect(() => setInd(!!args.indeterminate), [args.indeterminate]);
    return (
      <Checkbox
        {...args}
        checked={c}
        indeterminate={ind}
        onChange={(next) => {
          setInd(false);
          setC(next);
        }}
      />
    );
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Checked: Story = {args: {checked: true}};
export const Indeterminate: Story = {args: {indeterminate: true}};
export const Error: Story = {args: {error: true}};
export const DisabledUnchecked: Story = {args: {disabled: true}};
export const DisabledChecked: Story = {args: {disabled: true, checked: true}};
