import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {MaterialShape, ShapeMorph, SHAPE_NAMES} from './MaterialShape';

const meta = {
  title: 'Expressive/MaterialShape',
  tags: ['autodocs'],
  component: MaterialShape,
  args: {name: 'cookie9', size: 96},
  argTypes: {
    name: {control: 'select', options: SHAPE_NAMES},
    size: {control: {type: 'range', min: 24, max: 240, step: 4}},
    color: {control: 'color'},
  },
} satisfies Meta<typeof MaterialShape>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Gallery: Story = {
  render: (args) => (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 16}}>
      {SHAPE_NAMES.map((n) => <MaterialShape key={n} {...args} name={n} size={72} />)}
    </View>
  ),
};
export const Morph: Story = {render: () => <ShapeMorph from="circle" to="burst" trigger="loop" size={120} />};
export const MorphByProgress: Story = {render: () => <ShapeMorph from="cookie4" to="flower" progress={0.5} size={120} />};

/* The Motion toolbar global forces the shared `useReducedMotion` on: the looping morph holds on its first shape and a press lands at once. */
export const MorphReducedMotion: Story = {
  render: () => <ShapeMorph from="circle" to="burst" trigger="loop" size={120} />,
  globals: {motion: 'reduced'},
};
