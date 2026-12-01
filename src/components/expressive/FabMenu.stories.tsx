import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {FabMenu} from './FabMenu';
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
