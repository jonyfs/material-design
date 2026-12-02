import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Button} from '../buttons/Button';
import {CommandPalette, type Command} from './CommandPalette';
import {narrow, narrowRtl} from './storyFrames';
import {expectPointerLayers} from '../../testing/expectStateLayer';

const commands: Command[] = [
  {id: 'home', label: 'Go to Dashboard', group: 'Go to', icon: 'home', shortcut: 'G D'},
  {id: 'users', label: 'Go to Users', group: 'Go to', icon: 'person', shortcut: 'G U', keywords: 'people accounts'},
  {id: 'new', label: 'Create project', group: 'Create', icon: 'add', shortcut: 'C P'},
  {id: 'invite', label: 'Invite teammate', group: 'Create', icon: 'mail'},
  {id: 'settings', label: 'Open settings', group: 'Settings', icon: 'settings', shortcut: '⌘,'},
];

const meta = {
  title: 'Navigation/CommandPalette',
  tags: ['autodocs'],
  component: CommandPalette,
  args: {open: true, commands, placeholder: 'Search commands', emptyText: 'No matching commands'},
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

/** The backdrop is the theme scrim token at 32% opacity (as Dialog), not a literal rgba, and the panel stays opaque. */
export const ScrimToken: Story = {
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    await waitFor(() => {
      const fill = [...canvasElement.querySelectorAll<HTMLElement>('*')].find((n) => getComputedStyle(n).opacity === '0.32' && getComputedStyle(n).backgroundColor === 'rgb(0, 0, 0)');
      expect(fill).toBeTruthy();
    });
    expect(getComputedStyle(panel).opacity).toBe('1');
  },
};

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

const longCommands: Command[] = [
  {id: 'a', label: 'Go to the billing dashboard and review last month’s unpaid invoices', group: 'Go to', icon: 'receipt_long', shortcut: 'G B'},
  {id: 'b', label: 'Create project', group: 'Create', icon: 'add', shortcut: '⌘⇧N'},
];
/** A long command with a shortcut at 320dp: the label wraps and the shortcut keeps its box. */
export const LongLabelNarrow: Story = {args: {commands: longCommands}, decorators: [narrow]};
export const LongLabelNarrowRtl: Story = {args: {commands: longCommands}, decorators: [narrowRtl]};

/** Focus returns to the trigger however the palette closes: Escape, a click on the scrim, Enter on an item and a mouse click on an item. After Enter it must stay closed. */
export const FocusReturn: Story = {
  ...Interactive,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open palette'});
    const opened = async () => { await userEvent.click(trigger); return canvas.findByRole('combobox'); };
    const closedWithFocusOnTrigger = async () => {
      await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
      await new Promise((r) => setTimeout(r, 150)); // a reopen from a stray keypress would land here
      expect(canvas.queryByRole('dialog')).toBeNull();
      expect(trigger).toHaveFocus();
    };
    let field = await opened();
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await closedWithFocusOnTrigger();
    await opened();
    await userEvent.click(canvas.getByLabelText('Close command palette'));
    await closedWithFocusOnTrigger();
    field = await opened();
    await userEvent.type(field, 'cre');
    await userEvent.keyboard('{Enter}');
    await closedWithFocusOnTrigger();
    await opened();
    await userEvent.click(await canvas.findByRole('option', {name: /Create project/}));
    await closedWithFocusOnTrigger();
  },
};

/** The accessible name of the backdrop close button can be replaced. */
export const CloseLabelOverride: Story = {
  args: {open: true, onClose: () => {}, closeLabel: 'Dismiss palette'},
  play: async () => {
    await expect(await within(document.body).findByRole('button', {name: 'Dismiss palette'})).toBeTruthy();
  },
};

/** Web: hover and press tint a command row with the state-layer tokens. Focus stays in the input (aria-activedescendant), so a row has no focus layer. */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    const rows = await within(canvasElement).findAllByRole('option');
    await expectPointerLayers(rows[2]);
  },
};
