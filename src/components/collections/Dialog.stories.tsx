import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from '../buttons/Button';
import {Dialog} from './Dialog';
import {ThemedText, Rtl, LONG} from './StoryText';

const meta = {
  title: 'Collections/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  args: {headline: 'Discard draft?', stackedActions: false},
  argTypes: {stackedActions: {control: 'boolean'}},
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(props: React.ComponentProps<typeof Dialog>) {
  const [open, setOpen] = React.useState(false);
  const close = () => setOpen(false);
  return (
    <View style={{height: 560, position: 'relative', overflow: 'hidden'}}>
      <Button onPress={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        {...props}
        open={open}
        onDismiss={close}
        actions={props.actions ?? <><Button variant="text" onPress={close}>Keep editing</Button><Button variant="text" onPress={close}>Discard draft</Button></>}>
        <ThemedText>{props.children ?? 'Your unsaved changes will be lost.'}</ThemedText>
      </Dialog>
    </View>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const StackedActions: Story = {args: {stackedActions: true}, render: (args) => <Demo {...args} />};
export const LongContent: Story = {
  args: {headline: 'Discard this draft and all of its attached comments?', children: [LONG, LONG, LONG, LONG, LONG, LONG, LONG].join(' ')},
  render: (args) => <Demo {...args} />,
};
export const LongActionLabels: Story = {
  args: {
    actions: <><Button variant="text">Keep editing this draft</Button><Button variant="text">Discard draft and comments</Button></>,
  },
  render: (args) => <Demo {...args} />,
};
export const RightToLeft: Story = {render: (args) => <Rtl><Demo {...args} /></Rtl>};
