import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {StatePressable} from './StatePressable';
import {useTheme} from '../../theme/ThemeContext';

const meta: Meta<typeof StatePressable> = {
  title: 'Buttons/StatePressable',
  component: StatePressable,
  tags: ['autodocs'],
  argTypes: {
    disabled: {control: 'boolean'},
    accessibilityRole: {control: 'select', options: ['button', 'link', 'tab', 'menuitem']},
  },
  args: {color: '#6750A4', radius: 12, disabled: false, accessibilityLabel: 'Open details', accessibilityRole: 'button'},
};
export default meta;
type Story = StoryObj<typeof StatePressable>;

function Demo(args: React.ComponentProps<typeof StatePressable>) {
  const {colors, typescale} = useTheme();
  return (
    <StatePressable {...args} style={{padding: 16, borderRadius: 12, backgroundColor: colors.surfaceContainerHigh}}>
      <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>Open details</Text>
    </StatePressable>
  );
}

export const Default: Story = {render: (args) => <View style={{padding: 16}}><Demo {...args} /></View>};
export const Disabled: Story = {args: {disabled: true}, render: (args) => <View style={{padding: 16}}><Demo {...args} /></View>};
