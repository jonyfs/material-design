import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {Button} from '../buttons/Button';
import {BottomSheet} from './BottomSheet';

/** The sheet is absolutely positioned, so the stage gives it a bounded frame. */
const Stage = ({children}: {children: React.ReactNode}) => (
  <View style={{height: 480, position: 'relative', overflow: 'hidden'}}>{children}</View>
);

const meta = {
  title: 'Sheets/BottomSheet',
  component: BottomSheet,
  tags: ['autodocs'],
  args: {open: false, variant: 'modal'},
  argTypes: {
    variant: {control: 'select', options: ['standard', 'modal']},
    open: {control: 'boolean'},
    height: {control: 'number'},
  },
} satisfies Meta<typeof BottomSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

const Content = () => <Text>Sheet content goes here.</Text>;

function Demo(args: React.ComponentProps<typeof BottomSheet>) {
  const [open, setOpen] = React.useState(false);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Open sheet</Button>
      <BottomSheet {...args} open={open} onDismiss={() => setOpen(false)}>
        <Content />
      </BottomSheet>
    </Stage>
  );
}

export const Modal: Story = {render: (args) => <Demo {...args} />};
export const Standard: Story = {args: {variant: 'standard'}, render: (args) => <Demo {...args} />};
export const WithHandleAndHeader: Story = {
  args: {onHeightChange: () => {}, header: <Text style={{fontSize: 22}}>Header</Text>},
  render: (args) => <Demo {...args} />,
};
export const OpenInline: Story = {
  args: {open: true, variant: 'standard'},
  render: (args) => (
    <Stage>
      <BottomSheet {...args}>
        <Content />
      </BottomSheet>
    </Stage>
  ),
};
