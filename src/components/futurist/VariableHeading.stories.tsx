import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {VariableHeading} from './VariableHeading';

const meta = {
  title: 'Futurist/VariableHeading',
  component: VariableHeading,
  tags: ['autodocs'],
  args: {children: 'Signal and noise', trigger: 'press'},
  argTypes: {
    trigger: {control: 'inline-radio', options: ['press', 'scroll', 'none']},
    axes: {control: 'object'},
  },
  decorators: [
    (Story) => (
      <ThemeProvider theme="futurist" scheme={undefined} mode="dark" contrast="standard">
        <View style={{backgroundColor: '#000', padding: 24}}>
          <Story />
        </View>
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof VariableHeading>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OnPress: Story = {};
export const OnScroll: Story = {args: {trigger: 'scroll'}};
export const FixedLight: Story = {args: {trigger: 'none', axes: {wght: 200}}};
export const FixedHeavy: Story = {args: {trigger: 'none', axes: {wght: 900, wdth: 110}}};
