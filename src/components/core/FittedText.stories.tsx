import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {FittedText} from './FittedText';
import {ThemedText} from '../collections/StoryText';

const meta = {
  title: 'Core/FittedText',
  tags: ['autodocs'],
  component: FittedText,
  args: {children: '$1,250,000.00', fontScale: 1},
  argTypes: {
    children: {control: 'text'},
    fontScale: {control: {type: 'range', min: 1, max: 2, step: 0.25}},
    minRole: {control: 'select', options: [undefined, 'headlineLarge', 'headlineMedium', 'headlineSmall', 'titleLarge']},
  },
  render: (args) => (
    <View style={{width: 360, maxWidth: '100%', alignSelf: 'flex-start'}}>
      <FittedText {...args} />
    </View>
  ),
} satisfies Meta<typeof FittedText>;

export default meta;
type Story = StoryObj<typeof meta>;

const Box = ({width, scale, label, text = '$1,250,000.00', ...rest}: {width: number; scale: number; label: string; text?: string} & Partial<React.ComponentProps<typeof FittedText>>) => (
  <View style={{gap: 4}}>
    <ThemedText>{label}</ThemedText>
    <View style={{width, maxWidth: "100%", borderWidth: 1, borderStyle: 'dashed', borderColor: '#888'}}>
      <FittedText fontScale={scale} {...rest}>{text}</FittedText>
    </View>
  </View>
);

/** Plenty of room: the largest role. Narrow the box with the Width stories to watch it step down. */
export const Default: Story = {};

/** Three widths at the system font size: the same amount steps down and finally truncates. */
export const ThreeWidths: Story = {
  render: () => (
    <View style={{gap: 16}}>
      <Box width={360} scale={1} label="360dp" />
      <Box width={240} scale={1} label="240dp" />
      <Box width={140} scale={1} label="140dp" />
    </View>
  ),
};

/** Two font scales in the same 220dp box: the larger scale picks a smaller role. */
export const TwoFontScales: Story = {
  render: () => (
    <View style={{gap: 16}}>
      <Box width={220} scale={1} label="Font scale 1.0" text="$1,250.00" />
      <Box width={220} scale={1.75} label="Font scale 1.75" text="$1,250.00" />
    </View>
  ),
};

/** `minRole` stops the ladder early: below it the text is cut with an ellipsis instead of getting smaller. */
export const StopsAtMinRole: Story = {
  render: () => (
    <View style={{gap: 16}}>
      <Box width={200} scale={1} label="minRole headlineLarge, 200dp" minRole="headlineLarge" />
    </View>
  ),
};

/** Even the smallest role does not fit, so the last role truncates with an ellipsis. */
export const Truncates: Story = {
  render: () => <Box width={96} scale={1} label="96dp" text="$1,250,000,000.00" />,
};

export const CustomRoles: Story = {
  args: {roles: ['headlineMedium', 'titleMedium', 'bodyLarge'], children: 'Next appointment: Thursday 13:05'},
};
