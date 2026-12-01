import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {LinearProgress} from './LinearProgress';

const meta = {
  title: 'Collections/LinearProgress',
  tags: ['autodocs'],
  component: LinearProgress,
  args: {value: 0.6, accessibilityLabel: 'Uploading'},
  argTypes: {
    value: {control: {type: 'range', min: 0, max: 1, step: 0.05}},
    indeterminate: {control: 'boolean'},
  },
} satisfies Meta<typeof LinearProgress>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Indeterminate: Story = {args: {indeterminate: true}};
export const Complete: Story = {args: {value: 1}};

/* The Motion toolbar global forces the shared `useReducedMotion` on: the indeterminate bar holds still instead of sweeping. */
export const ReducedMotion: Story = {
  args: {indeterminate: true},
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Uploading'})).toBeVisible();
  },
};
