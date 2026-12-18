import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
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
    accessibilityLabel: {control: 'text'},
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

/** A count passed as a string of digits is capped like a number, so the pill keeps its width (#230). */
export const NumericString: Story = {
  args: {count: '1204', max: 99},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByText('99+')).toBeVisible();
    within(canvasElement).getByRole('img', {name: '1204 unread messages'});
  },
};

/** The whole announcement can be replaced, for a language whose word order differs (#230). */
export const CustomAnnouncement: Story = {
  args: {count: 3, accessibilityLabel: 'Unread: 3'},
  play: async ({canvasElement}) => {
    const badge = within(canvasElement).getByRole('img', {name: 'Unread: 3'});
    /* `accessible` is for iOS; on the web it must not make the badge a tab stop. */
    await expect(badge.hasAttribute('tabindex')).toBe(false);
  },
};
