import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View, Text} from '../../rn';
import {Button} from '../buttons/Button';
import {SideSheet} from './SideSheet';

/** The sheet is absolutely positioned, so the stage gives it a bounded frame. */
const Stage = ({children}: {children: React.ReactNode}) => (
  <View style={{height: 480, position: 'relative', overflow: 'hidden'}}>{children}</View>
);

const meta = {
  title: 'Sheets/SideSheet',
  component: SideSheet,
  tags: ['autodocs'],
  args: {open: false, variant: 'modal', headline: 'Filters', width: 320},
  argTypes: {
    variant: {control: 'select', options: ['standard', 'modal']},
    open: {control: 'boolean'},
    width: {control: {type: 'number', min: 256, max: 400}},
    headline: {control: 'text'},
  },
} satisfies Meta<typeof SideSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(args: React.ComponentProps<typeof SideSheet>) {
  const [open, setOpen] = React.useState(false);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Open side sheet</Button>
      <SideSheet {...args} open={open} onDismiss={() => setOpen(false)}>
        <Text>Sheet content goes here.</Text>
      </SideSheet>
    </Stage>
  );
}

export const Modal: Story = {render: (args) => <Demo {...args} />};
export const Standard: Story = {args: {variant: 'standard'}, render: (args) => <Demo {...args} />};
export const WithActions: Story = {
  args: {actions: <Button variant="text">Done</Button>},
  render: (args) => <Demo {...args} />,
};
export const OpenInline: Story = {
  args: {open: true, variant: 'standard'},
  render: (args) => (
    <Stage>
      <SideSheet {...args}>
        <Text>Sheet content goes here.</Text>
      </SideSheet>
    </Stage>
  ),
};
