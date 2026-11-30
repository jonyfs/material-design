import React from 'react';
import {View, useWindowDimensions} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from '../buttons/Button';
import {Dialog} from './Dialog';
import {ThemedText, Rtl, LONG} from './StoryText';

const meta = {
  title: 'Collections/Dialog',
  component: Dialog,
  args: {headline: 'Discard draft?', stackedActions: false},
  argTypes: {stackedActions: {control: 'boolean'}},
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Stage tall enough to hold the open dialog (its cap is a share of the window), so nothing clips above the viewport. */
function Stage({children, autoHeight}: {children: React.ReactNode; autoHeight?: boolean}) {
  const {height} = useWindowDimensions();
  return <View style={{position: 'relative', minHeight: autoHeight ? undefined : height, paddingVertical: autoHeight ? 120 : 0}}>{children}</View>;
}

function Demo({initialOpen = false, autoHeight = false, ...props}: React.ComponentProps<typeof Dialog> & {initialOpen?: boolean; autoHeight?: boolean}) {
  const [open, setOpen] = React.useState(initialOpen);
  const close = () => setOpen(false);
  return (
    <Stage autoHeight={autoHeight}>
      <Button onPress={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        {...props}
        open={open}
        onDismiss={close}
        actions={props.actions ?? <><Button variant="text" onPress={close}>Keep editing</Button><Button variant="text" onPress={close}>Discard draft</Button></>}>
        <ThemedText>{props.children ?? 'Your unsaved changes will be lost.'}</ThemedText>
      </Dialog>
    </Stage>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
/** An open dialog in a container that is only as tall as its trigger: the surface must keep its content height. */
export const InAutoHeightContainer: Story = {render: (args) => <Demo {...args} initialOpen autoHeight />};
export const StackedActions: Story = {args: {stackedActions: true}, render: (args) => <Demo {...args} />};
export const LongContent: Story = {
  args: {headline: 'Discard this draft and all of its attached comments?', children: [LONG, LONG, LONG, LONG, LONG, LONG, LONG].join(' ')},
  render: (args) => <Demo {...args} />,
};
/** `bodyLabel` names the scrollable body, in place of the headline fallback. */
export const CustomBodyLabel: Story = {
  args: {headline: 'Discard this draft?', bodyLabel: 'Draft details', children: [LONG, LONG, LONG, LONG, LONG, LONG, LONG].join(' ')},
  render: (args) => <Demo {...args} initialOpen />,
};
export const LongActionLabels: Story = {
  args: {
    actions: <><Button variant="text">Keep editing this draft</Button><Button variant="text">Discard draft and comments</Button></>,
  },
  render: (args) => <Demo {...args} />,
};
export const RightToLeft: Story = {render: (args) => <Rtl><Demo {...args} /></Rtl>};
