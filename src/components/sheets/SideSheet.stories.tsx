import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {View} from '../../rn';
import {ThemedText} from '../collections/StoryText';
import {Button} from '../buttons/Button';
import {SideSheet} from './SideSheet';

/** The sheet is absolutely positioned, so the stage gives it a bounded frame. */
const Stage = ({children}: {children: React.ReactNode}) => (
  <View style={{height: 480, position: 'relative', overflow: 'hidden'}}>{children}</View>
);

const meta = {
  title: 'Sheets/SideSheet',
  tags: ['autodocs'],
  component: SideSheet,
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
      <Button onPress={() => setOpen(true)}>Show filters</Button>
      <SideSheet {...args} open={open} onDismiss={() => setOpen(false)}>
        <ThemedText>Choose which results to show.</ThemedText>
      </SideSheet>
    </Stage>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const Modal: Story = {render: (args) => <Demo {...args} />};
export const Standard: Story = {args: {variant: 'standard'}, render: (args) => <Demo {...args} />};
export const WithActions: Story = {
  args: {actions: <><Button variant="text">Clear filters</Button><Button variant="text">Apply filters</Button></>},
  render: (args) => <Demo {...args} />,
};
export const OpenInline: Story = {
  args: {open: true, variant: 'standard'},
  render: (args) => (
    <Stage>
      <SideSheet {...args}>
        <ThemedText>Choose which results to show.</ThemedText>
      </SideSheet>
    </Stage>
  ),
};
export const LongHeadlineAndContent: Story = {
  args: {open: true, headline: 'Filter the list of all projects by owner, status and due date', actions: <><Button variant="text">Clear filters</Button><Button variant="text">Apply filters</Button></>},
  render: (args) => (
    <Stage>
      <SideSheet {...args}>
        {Array.from({length: 20}, (_, i) => <ThemedText key={i}>Owner {i + 1}</ThemedText>)}
      </SideSheet>
    </Stage>
  ),
};

/** The accessible name of the close button can be replaced. */
export const CloseLabelOverride: Story = {
  args: {open: true, onDismiss: () => {}, closeLabel: 'Dismiss panel'},
  play: async () => {
    await expect(await within(document.body).findByRole('button', {name: 'Dismiss panel'})).toBeTruthy();
  },
};
