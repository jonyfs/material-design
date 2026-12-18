import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {LoadingIndicator} from './LoadingIndicator';

const meta = {
  title: 'Expressive/LoadingIndicator',
  tags: ['autodocs'],
  component: LoadingIndicator,
  args: {size: 48, contained: false},
  argTypes: {
    size: {control: {type: 'range', min: 24, max: 160, step: 4}},
    contained: {control: 'boolean'},
    color: {control: 'color'},
  },
} satisfies Meta<typeof LoadingIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Contained: Story = {args: {contained: true}};
export const Large: Story = {args: {size: 120}};
export const CustomColor: Story = {args: {color: '#d0021b'}};

/* Forces the shared `useReducedMotion` on: the shape stays on its first frame instead of morphing. */
export const ReducedMotion: Story = {
  beforeEach: () => {
    (globalThis as any).__mdReducedMotion = true;
    return () => { delete (globalThis as any).__mdReducedMotion; };
  },
};

/** The spoken name defaults to "Loading" and can be replaced, for a translation or a more specific message. */
export const CustomLabel: Story = {
  args: {accessibilityLabel: 'Loading messages'},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading messages'})).toBeInTheDocument();
  },
};
export const DefaultLabel: Story = {
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toBeInTheDocument();
  },
};
