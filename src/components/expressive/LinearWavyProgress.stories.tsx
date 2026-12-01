import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {LinearWavyProgress, CircularWavyProgress} from './LinearWavyProgress';

const meta = {
  title: 'Expressive/LinearWavyProgress',
  tags: ['autodocs'],
  component: LinearWavyProgress,
  args: {value: 0.6, amplitude: 4, wavelength: 40, thickness: 4, width: 280},
  argTypes: {
    value: {control: {type: 'range', min: 0, max: 1, step: 0.01}},
    amplitude: {control: {type: 'range', min: 0, max: 10, step: 1}},
    wavelength: {control: {type: 'range', min: 10, max: 120, step: 2}},
    thickness: {control: {type: 'range', min: 2, max: 12, step: 1}},
    width: {control: {type: 'range', min: 80, max: 600, step: 10}},
  },
} satisfies Meta<typeof LinearWavyProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Indeterminate: Story = {args: {value: undefined}};
export const Flat: Story = {args: {amplitude: 0}};
export const Thick: Story = {args: {thickness: 8, amplitude: 6}};
export const Circular: Story = {render: () => <CircularWavyProgress value={0.6} />};
export const CircularIndeterminate: Story = {render: () => <CircularWavyProgress />};

/* Forces the shared `useReducedMotion` on: the wave holds still instead of scrolling. */
export const ReducedMotion: Story = {
  args: {value: undefined},
  beforeEach: () => {
    (globalThis as any).__mdReducedMotion = true;
    return () => { delete (globalThis as any).__mdReducedMotion; };
  },
};
