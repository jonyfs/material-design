import React from 'react';
import {expect, userEvent} from 'storybook/test';
import {sampleApart, wait} from '../../testing/motionProbe';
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

const pathOf = (canvas: HTMLElement) => canvas.querySelector('svg path')!.getAttribute('d');
const hoverTarget = (canvas: HTMLElement) => canvas.querySelector('svg')!.parentElement as HTMLElement;

/* The Motion toolbar global forces the shared `useReducedMotion` on: a hover lands on the final shape at once, with no intermediate path. */
export const MorphReducedMotion: Story = {
  render: () => <ShapeMorph from="circle" to="burst" trigger="hover" size={120} />,
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const start = pathOf(canvasElement);
    await userEvent.hover(hoverTarget(canvasElement));
    const landed = pathOf(canvasElement);
    await expect(landed).not.toBe(start);
    await wait(150);
    await expect(pathOf(canvasElement)).toBe(landed);
    await wait(700);
    await expect(pathOf(canvasElement)).toBe(landed);
  },
};

/* Control: under full motion the path 150 ms into the morph is neither the start nor the final shape. */
export const MorphAnimatesUnderFullMotion: Story = {
  render: () => <ShapeMorph from="circle" to="burst" trigger="hover" size={120} />,
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const start = pathOf(canvasElement);
    await userEvent.hover(hoverTarget(canvasElement));
    await wait(150);
    const mid = pathOf(canvasElement);
    await wait(700);
    const end = pathOf(canvasElement);
    await expect(mid).not.toBe(start);
    await expect(mid).not.toBe(end);
  },
};

/* Reduced motion: the looping morph never toggles. Full motion toggles every duration + 500 ms. */
export const MorphLoopReducedMotion: Story = {
  render: () => <ShapeMorph from="circle" to="burst" trigger="loop" duration={100} size={120} />,
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const [a, b] = await sampleApart(() => pathOf(canvasElement), 900);
    await expect(a).toBe(b);
  },
};

export const MorphLoopFullMotion: Story = {
  render: () => <ShapeMorph from="circle" to="burst" trigger="loop" duration={100} size={120} />,
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const [a, b] = await sampleApart(() => pathOf(canvasElement), 900);
    await expect(a).not.toBe(b);
  },
};
