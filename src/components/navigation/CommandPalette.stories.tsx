import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {Button} from '../buttons/Button';
import {CommandPalette, type Command} from './CommandPalette';

const commands: Command[] = [
  {id: 'home', label: 'Go to Dashboard', group: 'Go to', icon: 'home', shortcut: 'G D'},
  {id: 'users', label: 'Go to Users', group: 'Go to', icon: 'person', shortcut: 'G U', keywords: 'people accounts'},
  {id: 'new', label: 'Create project', group: 'Create', icon: 'add', shortcut: 'C P'},
  {id: 'invite', label: 'Invite teammate', group: 'Create', icon: 'mail'},
  {id: 'settings', label: 'Open settings', group: 'Settings', icon: 'settings', shortcut: '⌘,'},
];

const meta = {
  title: 'Navigation/CommandPalette',
  component: CommandPalette,
  tags: ['autodocs'],
  args: {open: true, commands, placeholder: 'Search or jump to…', emptyText: 'No commands match'},
  argTypes: {
    open: {control: 'boolean'},
    placeholder: {control: 'text'},
    emptyText: {control: 'text'},
  },
  decorators: [
    (Story) => (
      <View style={{minHeight: 480, position: 'relative'}}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoGroups: Story = {
  args: {commands: commands.map(({group, ...c}) => c)},
};
export const Empty: Story = {args: {commands: []}};

/** Open and close the palette from a button; Escape and the scrim also close it. */
export const Interactive: Story = {
  args: {open: false},
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    /* minHeight: the scrim is absolutely positioned and fills this View, its nearest positioned
       ancestor, so the View has to be as tall as the decorator for the scrim to cover the story. */
    return (
      <View style={{minHeight: 480}}>
        <Button onPress={() => setOpen(true)}>Open palette</Button>
        <CommandPalette {...args} open={open} onClose={() => setOpen(false)} />
      </View>
    );
  },
};
