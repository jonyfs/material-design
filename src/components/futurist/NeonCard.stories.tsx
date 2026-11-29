import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {NeonCard} from './NeonCard';

const meta = {
  title: 'Futurist/NeonCard',
  component: NeonCard,
  tags: ['autodocs'],
  args: {accent: 'primary', alt: false, interactive: false},
  argTypes: {
    accent: {control: 'inline-radio', options: ['primary', 'secondary', 'tertiary']},
    alt: {control: 'boolean'},
    interactive: {control: 'boolean'},
  },
  render: (args) => (
    <NeonCard {...args} style={{maxWidth: 360}}>
      <Text style={{color: '#fff'}}>Neon edge, glow on the container only</Text>
    </NeonCard>
  ),
  decorators: [
    (Story) => (
      <ThemeProvider theme="futurist" scheme={undefined} mode="dark" contrast="standard">
        <View style={{backgroundColor: '#000', padding: 24}}>
          <Story />
        </View>
      </ThemeProvider>
    ),
  ],
} satisfies Meta<typeof NeonCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Secondary: Story = {args: {accent: 'secondary'}};
export const Tertiary: Story = {args: {accent: 'tertiary'}};
export const Mirrored: Story = {args: {alt: true}};
export const Interactive: Story = {args: {interactive: true, onPress: () => {}}};
