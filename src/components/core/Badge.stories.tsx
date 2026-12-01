import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Badge} from './Badge';

const meta = {
  title: 'Core/Badge',
  component: Badge,
  // Example for storybook-addon-tag-badges (see docs/storybook-toolbar.md).
  tags: ['autodocs', 'new'],
  args: {count: 3, label: 'unread messages'},
  argTypes: {
    count: {control: 'number'},
    max: {control: 'number'},
    label: {control: 'text'},
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Dot: Story = {args: {count: undefined, label: 'new activity'}};
export const Capped: Story = {args: {count: 1200, max: 99}};
export const TextCount: Story = {args: {count: 'New', label: undefined}};
export const Large: Story = {args: {count: 123456, max: 99999, label: 'unread messages'}};
export const LongText: Story = {args: {count: 'Updated just now', label: undefined}};
