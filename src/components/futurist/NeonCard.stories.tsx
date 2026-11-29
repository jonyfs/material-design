import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {ThemeProvider, useTheme} from '../../theme/ThemeProvider';
import {NeonCard} from './NeonCard';

/** Child text in the theme's on-surface role, so it follows the contrast toolbar. */
function Label({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return <Text style={{color: colors.onSurface}}>{children}</Text>;
}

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
      <Label>Neon edge, glow on the container only</Label>
    </NeonCard>
  ),
  decorators: [
    (Story, ctx) => (
      <ThemeProvider theme="futurist" scheme={undefined} mode={ctx.globals.mode} contrast={ctx.globals.contrast}>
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
