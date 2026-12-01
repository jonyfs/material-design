import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {CircularProgress} from './CircularProgress';

const meta = {
  title: 'Collections/CircularProgress',
  tags: ['autodocs'],
  component: CircularProgress,
  args: {value: 0.6, accessibilityLabel: 'Loading'},
  argTypes: {
    value: {control: {type: 'range', min: 0, max: 1, step: 0.05}},
    indeterminate: {control: 'boolean'},
    size: {control: 'number'},
    strokeWidth: {control: 'number'},
  },
} satisfies Meta<typeof CircularProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Indeterminate: Story = {args: {indeterminate: true}};
export const Large: Story = {args: {size: 96, strokeWidth: 8}};

/* The Motion toolbar global forces the shared `useReducedMotion` on: the spinner holds still but stays a labelled progressbar. */
export const ReducedMotion: Story = {
  args: {indeterminate: true},
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toBeVisible();
  },
};
