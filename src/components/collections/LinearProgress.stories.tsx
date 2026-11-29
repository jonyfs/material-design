import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {LinearProgress} from './LinearProgress';

const meta = {
  title: 'Collections/LinearProgress',
  component: LinearProgress,
  tags: ['autodocs'],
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
