import React from 'react';
import {expect, waitFor} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {GroupedMenu, type GroupedMenuGroup} from './GroupedMenu';
import {Icon} from '../core/Icon';
import {narrow, narrowRtl} from './storyFrames';

const groups: GroupedMenuGroup[] = [
  {key: 'view', label: 'Layout', selectionMode: 'single', selected: ['list'], items: [
    {key: 'list', label: 'List'}, {key: 'grid', label: 'Grid'}, {key: 'compact', label: 'Compact'},
  ]},
  {key: 'show', label: 'Show', selectionMode: 'multiple', selected: ['sender', 'preview'], items: [
    {key: 'sender', label: 'Sender'}, {key: 'preview', label: 'Preview'}, {key: 'avatars', label: 'Avatars', disabled: true},
  ]},
  {key: 'actions', label: 'Actions', items: [
    {key: 'refresh', label: 'Refresh', icon: <Icon name="refresh" size={20} />, trailing: 'R'},
    {key: 'settings', label: 'Settings', icon: <Icon name="settings" size={20} />},
  ]},
];

const meta = {
  title: 'Navigation/GroupedMenu',
  tags: ['autodocs'],
  component: GroupedMenu,
  args: {open: true, groups},
  argTypes: {
    open: {control: 'boolean'},
    onSelectionChange: {action: 'selectionChange'},
    onAction: {action: 'action'},
    onDismiss: {action: 'dismiss'},
  },
} satisfies Meta<typeof GroupedMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The menu is controlled; this keeps the groups' selections and takes `groups` back when the control edits them. */
function Live(args: React.ComponentProps<typeof GroupedMenu>) {
  const [state, setState] = React.useState(args.groups);
  React.useEffect(() => setState(args.groups), [args.groups]);
  return (
    <GroupedMenu
      {...args}
      groups={state}
      onSelectionChange={(k, sel) => {
        setState((gs) => gs.map((g) => (g.key === k ? {...g, selected: sel} : g)));
        args.onSelectionChange?.(k, sel);
      }}
    />
  );
}

export const Default: Story = {render: (args) => <Live {...args} />};
export const Closed: Story = {args: {open: false}, render: (args) => <Live {...args} />};
export const LongLabelsNarrow: Story = {
  decorators: [narrow],
  args: {groups: [{key: 'g', label: 'A heading that is quite long for a menu', selectionMode: 'multiple', selected: [], items: [
    {key: 'a', label: 'Include messages from every folder, including archived ones'},
    {key: 'b', label: 'Short'},
  ]}]},
  render: (args) => <Live {...args} />,
};
export const NarrowRtl: Story = {decorators: [narrowRtl], render: (args) => <Live {...args} />};

/** Web: hover, keyboard focus and press tint an item with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10), shaped like the item. A checked item keeps its container. */
export const StateLayers: Story = {
  render: (args) => <Live {...args} />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="menuitem"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="menuitem"]')[0], {programmaticFocus: true});
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="menuitemradio"]')[1], {programmaticFocus: true});
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')[1], {programmaticFocus: true});
  },
};
