import React from 'react';
import {Text, View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from '../buttons/Button';
import {Dialog} from './Dialog';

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
    <View>
      <Button onPress={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        {...props}
        open={open}
        onDismiss={close}
        actions={<><Button variant="text" onPress={close}>Cancel</Button><Button variant="text" onPress={close}>Discard</Button></>}>
        <Text>Your unsaved changes will be lost.</Text>
      </Dialog>
    </View>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const StackedActions: Story = {args: {stackedActions: true}, render: (args) => <Demo {...args} />};
