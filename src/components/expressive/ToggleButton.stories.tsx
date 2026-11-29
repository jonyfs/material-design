import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {ToggleButton, ElevatedToggleButton, TonalToggleButton, OutlinedToggleButton} from './ToggleButton';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/ToggleButton',
  component: ToggleButton,
  tags: ['autodocs'],
  args: {children: 'Favorite', variant: 'filled', size: 's', selected: false, disabled: false},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'elevated', 'tonal', 'outlined']},
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    selected: {control: 'boolean'},
    disabled: {control: 'boolean'},
    onChange: {action: 'change'},
  },
} satisfies Meta<typeof ToggleButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = {args: {selected: true}};
export const WithIcon: Story = {args: {icon: <Icon name="favorite" />}};
export const Disabled: Story = {args: {disabled: true}};
export const Interactive: Story = {
  render: (args) => {
    const [on, setOn] = React.useState(false);
    return <ToggleButton {...args} selected={on} onChange={setOn} />;
  },
};
export const Variants: Story = {
  render: (args) => (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
      <ToggleButton {...args}>Filled</ToggleButton>
      <ElevatedToggleButton {...args}>Elevated</ElevatedToggleButton>
      <TonalToggleButton {...args}>Tonal</TonalToggleButton>
      <OutlinedToggleButton {...args}>Outlined</OutlinedToggleButton>
    </View>
  ),
};
