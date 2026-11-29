import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {Radio} from './Radio';

const meta = {
  title: 'Forms/Radio',
  component: Radio,
  tags: ['autodocs'],
  args: {selected: false, disabled: false, error: false, accessibilityLabel: 'Option'},
  argTypes: {selected: {control: 'boolean'}, disabled: {control: 'boolean'}, error: {control: 'boolean'}},
  render: (args) => {
    const [s, setS] = React.useState(!!args.selected);
    React.useEffect(() => setS(!!args.selected), [args.selected]);
    return <Radio {...args} selected={s} onSelect={() => setS(true)} />;
  },
} satisfies Meta<typeof Radio>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = {args: {selected: true}};
export const Error: Story = {args: {error: true}};
export const ErrorSelected: Story = {args: {error: true, selected: true}};
export const Disabled: Story = {args: {disabled: true}};
export const DisabledSelected: Story = {args: {disabled: true, selected: true}};
export const Group: Story = {
  argTypes: {selected: {control: false}},
  render: (args) => {
    const [v, setV] = React.useState('b');
    return (
      <View accessibilityRole="radiogroup" style={{flexDirection: 'row', gap: 16}}>
        {['a', 'b', 'c'].map((k) => (
          <Radio key={k} disabled={args.disabled} error={args.error} selected={v === k} onSelect={() => setV(k)} accessibilityLabel={'Option ' + k} />
        ))}
      </View>
    );
  },
};
