import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Skeleton} from './Skeleton';

const meta = {
  title: 'Collections/Skeleton',
  tags: ['autodocs'],
  component: Skeleton,
  args: {variant: 'text', lines: 3},
  argTypes: {
    variant: {control: 'select', options: ['text', 'circle', 'rect']},
    lines: {control: 'number'},
  },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Circle: Story = {args: {variant: 'circle', width: 48, height: 48}};
export const Rect: Story = {args: {variant: 'rect', width: 240, aspectRatio: 16 / 9}};

/* `globalThis.__mdReducedMotion` forces the shared `useReducedMotion` on; the pulse holds at a static 75%. */
export const ReducedMotion: Story = {
  beforeEach: () => {
    (globalThis as any).__mdReducedMotion = true;
    return () => { delete (globalThis as any).__mdReducedMotion; };
  },
};
