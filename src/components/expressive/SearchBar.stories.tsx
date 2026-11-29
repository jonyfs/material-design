import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {SearchBar} from './SearchBar';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/SearchBar',
  component: SearchBar,
  tags: ['autodocs'],
  args: {placeholder: 'Search', disabled: false},
  argTypes: {disabled: {control: 'boolean'}, onChangeText: {action: 'changeText'}, onSubmit: {action: 'submit'}},
  render: (args) => {
    const [value, setValue] = React.useState(args.value ?? '');
    return <SearchBar {...args} value={value} onChangeText={(t) => { setValue(t); args.onChangeText?.(t); }} />;
  },
} satisfies Meta<typeof SearchBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithText: Story = {args: {value: 'Material design'}};
export const WithLeadingAndTrailing: Story = {args: {leading: <Icon name="menu" />, trailing: <Icon name="mic" />, placeholder: 'Search your files'}};
export const Disabled: Story = {args: {disabled: true}};
