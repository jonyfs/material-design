import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {StatusPill} from './StatusPill';
import {ThemedText, Rtl} from '../collections/StoryText';

const meta = {
  title: 'Core/StatusPill',
  tags: ['autodocs'],
  component: StatusPill,
  args: {tone: 'success', label: 'Confirmed'},
  argTypes: {
    tone: {control: 'select', options: ['neutral', 'success', 'warning', 'error', 'info']},
    label: {control: 'text'},
    icon: {control: 'text'},
  },
} satisfies Meta<typeof StatusPill>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithIcon: Story = {args: {tone: 'warning', label: 'Overdue', icon: 'schedule'}};

/** Every tone, with and without the leading icon. */
export const AllTones: Story = {
  render: () => (
    <View style={{gap: 12}}>
      {([['neutral', 'Scheduled', 'event'], ['success', 'Confirmed', 'check_circle'], ['warning', 'Overdue', 'schedule'], ['error', 'Cancelled', 'cancel'], ['info', 'Rescheduled', 'info']] as const).map(([tone, label, icon]) => (
        <View key={tone} style={{flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap'}}>
          <StatusPill tone={tone} label={label} />
          <StatusPill tone={tone} label={label} icon={icon} />
        </View>
      ))}
    </View>
  ),
};

/** A long label wraps inside a narrow column instead of being cut. */
export const LongLabel: Story = {
  args: {tone: 'info', label: 'Awaiting approval from the account owner', icon: 'info'},
  decorators: [(Story) => <View style={{width: 180}}><Story /></View>],
};

/** The accessible name may add words but must keep the visible label. */
export const AccessibleName: Story = {
  args: {tone: 'error', label: 'Overdue', accessibilityLabel: 'Payment status: overdue'},
  render: (args) => (
    <View style={{gap: 8}}>
      <StatusPill {...args} />
      <ThemedText>Screen readers announce "Payment status: overdue"; the visible text is "Overdue".</ThemedText>
    </View>
  ),
};

export const InRow: Story = {
  render: () => (
    <View style={{gap: 8}}>
      <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'}}>
        <ThemedText>Invoice 1042</ThemedText>
        <StatusPill tone="warning" label="Overdue" icon="schedule" />
      </View>
    </View>
  ),
};

export const RightToLeft: Story = {
  render: () => (
    <Rtl>
      <View style={{gap: 8}}>
        <StatusPill tone="success" label="Confirmed" icon="check_circle" />
        <StatusPill tone="error" label="Cancelled" />
      </View>
    </Rtl>
  ),
};
