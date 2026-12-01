import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {View} from '../../rn';
import {ThemedText} from '../collections/StoryText';
import {Button} from '../buttons/Button';
import {BottomSheet} from './BottomSheet';

/** The sheet is absolutely positioned, so the stage gives it a bounded frame. */
const Stage = ({children}: {children: React.ReactNode}) => (
  <View style={{height: 480, position: 'relative', overflow: 'hidden'}}>{children}</View>
);

const meta = {
  title: 'Sheets/BottomSheet',
  tags: ['autodocs'],
  component: BottomSheet,
  args: {open: false, variant: 'modal'},
  argTypes: {
    variant: {control: 'select', options: ['standard', 'modal']},
    open: {control: 'boolean'},
    height: {control: 'number'},
  },
} satisfies Meta<typeof BottomSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

const Content = () => <ThemedText>Choose how you want to share this album.</ThemedText>;

function Demo(args: React.ComponentProps<typeof BottomSheet>) {
  const [open, setOpen] = React.useState(false);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Share album</Button>
      <BottomSheet {...args} open={open} onDismiss={() => setOpen(false)}>
        <Content />
      </BottomSheet>
    </Stage>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const Modal: Story = {render: (args) => <Demo {...args} />};
export const Standard: Story = {args: {variant: 'standard'}, render: (args) => <Demo {...args} />};
export const WithHandleAndHeader: Story = {
  args: {onHeightChange: () => {}, header: 'Share album'},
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
export const TallContent: Story = {
  args: {open: true, header: 'Share this album with people you choose', height: 900},
  render: (args) => (
    <Stage>
      <BottomSheet {...args}>
        {Array.from({length: 14}, (_, i) => <ThemedText key={i}>Contact {i + 1} can view and comment on this album.</ThemedText>)}
      </BottomSheet>
    </Stage>
  ),
};

/** The accessible name of the drag handle can be replaced. */
export const HandleLabelOverride: Story = {
  args: {open: true, onHeightChange: () => {}, handleLabel: 'Resize sheet'},
  play: async () => {
    await expect(await within(document.body).findByLabelText('Resize sheet')).toHaveAttribute('aria-expanded');
  },
};
