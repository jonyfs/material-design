import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {FabMenu} from './FabMenu';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';
import {Icon} from '../core/Icon';

const items = [
  {key: 'note', label: 'New note', icon: <Icon name="edit_note" />},
  {key: 'photo', label: 'Add photo', icon: <Icon name="photo_camera" />},
  {key: 'file', label: 'Upload file', icon: <Icon name="upload_file" />},
];

const meta = {
  title: 'Expressive/FabMenu',
  tags: ['autodocs'],
  component: FabMenu,
  args: {items, open: false, icon: <Icon name="add" />, closeIcon: <Icon name="close" />},
  argTypes: {open: {control: 'boolean'}, onToggle: {action: 'toggle'}},
} satisfies Meta<typeof FabMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Open: Story = {args: {open: true}};
export const Interactive: Story = {
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    return <FabMenu {...args} open={open} onToggle={() => setOpen((o) => !o)} />;
  },
};

/** Web: the trigger is a menu button that reports whether it is open. */
export const AriaExpanded: Story = {
  play: async ({canvasElement}) => {
    const t = await within(canvasElement).findByRole('button', {name: 'Open menu'});
    await expect(t).toHaveAttribute('aria-haspopup', 'menu');
    await expect(t).toHaveAttribute('aria-expanded', 'false');
  },
};
export const AriaExpandedOpen: Story = {
  args: {open: true},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Close menu'})).toHaveAttribute('aria-expanded', 'true');
  },
};

/** The accessible name of the trigger can be replaced. */
export const OpenLabelOverride: Story = {
  args: {openLabel: 'Show actions'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Show actions'})).toBeTruthy();
  },
};

/** An item is 56dp at least and grows with its label at large text sizes instead of letting it overflow the pill. */
export const ItemGrowsWithText: Story = {
  args: {open: true},
  play: async ({canvasElement}) => {
    const item = within(canvasElement).getAllByRole('button')[0];
    const name = item.getAttribute('aria-label');
    const label = Array.from(item.querySelectorAll<HTMLElement>('*')).find((e) => e.childElementCount === 0 && e.textContent === name) as HTMLElement;
    await expectGrowsWithText(item, label, 56);
  },
};
