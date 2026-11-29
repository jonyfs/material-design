import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from 'react-native';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {GlassSurface} from './GlassSurface';

const meta = {
  title: 'Futurist/GlassSurface',
  component: GlassSurface,
  tags: ['autodocs'],
  args: {prism: false, float: false, layer: 1, intensity: 40},
  argTypes: {
    prism: {control: 'boolean'},
    float: {control: 'boolean'},
    layer: {control: 'inline-radio', options: [1, 2, 3]},
    intensity: {control: {type: 'range', min: 0, max: 100, step: 5}},
  },
  render: (args) => (
    <GlassSurface {...args} style={{maxWidth: 360}}>
      <Text style={{color: '#fff'}}>Frosted panel over a dark field</Text>
    </GlassSurface>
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
} satisfies Meta<typeof GlassSurface>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Prism: Story = {args: {prism: true}};
export const Floating: Story = {args: {float: true}};
export const Layer2: Story = {args: {layer: 2}};
export const Layer3: Story = {args: {layer: 3}};
