import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {ToggleFab} from './ToggleFab';
import {Fab} from './Fab';
import {Icon} from '../core/Icon';
import {narrowRtl} from '../navigation/storyFrames';

const meta = {
  title: 'Buttons/ToggleFab',
  tags: ['autodocs'],
  component: ToggleFab,
  args: {expanded: false, label: 'Create', size: 'medium', controlsMenu: true, icon: <Icon name="add" />},
  argTypes: {
    expanded: {control: 'boolean'},
    size: {control: 'select', options: ['medium', 'large']},
    controlsMenu: {control: 'boolean'},
    label: {control: 'text'},
    onExpandedChange: {action: 'expandedChange'},
  },
} satisfies Meta<typeof ToggleFab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Takes `expanded` from the control and flips it on press; a later control change wins. */
function Live(args: React.ComponentProps<typeof ToggleFab>) {
  const [open, setOpen] = React.useState(!!args.expanded);
  React.useEffect(() => setOpen(!!args.expanded), [args.expanded]);
  return <ToggleFab {...args} expanded={open} onExpandedChange={(v) => { setOpen(v); args.onExpandedChange?.(v); }} />;
}

export const Default: Story = {render: (args) => <Live {...args} />};
export const Expanded: Story = {args: {expanded: true}, render: (args) => <Live {...args} />};
export const Large: Story = {args: {size: 'large'}, render: (args) => <Live {...args} />};
export const WithCloseIcon: Story = {args: {expandedIcon: <Icon name="close" />}, render: (args) => <Live {...args} />};
export const NarrowRtl: Story = {decorators: [narrowRtl], render: (args) => <Live {...args} />};

/** The toggle drives the same flag that shows the actions above it. */
export const WithActions: Story = {
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    return (
      <View style={{alignItems: 'flex-end', gap: 12}}>
        {open ? (
          <>
            <Fab variant="secondary" label="New note" icon={<Icon name="edit_note" />} />
            <Fab variant="secondary" label="Add photo" icon={<Icon name="photo_camera" />} />
          </>
        ) : null}
        <ToggleFab {...args} expanded={open} onExpandedChange={setOpen} />
      </View>
    );
  },
};
