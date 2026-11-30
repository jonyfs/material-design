import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {SpokenText, ScreenReaderOnly} from './SpokenText';
import {StatusPill} from './StatusPill';
import {ThemedText} from '../collections/StoryText';

const meta = {
  title: 'Core/SpokenText',
  component: SpokenText,
  args: {shown: '13:05', spoken: 'one oh five PM'},
  argTypes: {
    shown: {control: 'text'},
    spoken: {control: 'text'},
  },
} satisfies Meta<typeof SpokenText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The eye sees `13:05`; a screen reader says "one oh five PM" once, never the literal digits. */
export const Default: Story = {
  render: (args) => (
    <View style={{gap: 8}}>
      <SpokenText {...args} />
      <ThemedText>Screen reader note: announced as "{args.spoken || args.shown}".</ThemedText>
    </View>
  ),
};

export const Amount: Story = {
  args: {shown: '$1,250.00', spoken: 'one thousand two hundred fifty dollars'},
  render: Default.render,
};

/** With no `spoken`, the shown text is exposed as it is. */
export const NoSpokenText: Story = {args: {spoken: undefined}, render: Default.render};

/** `ScreenReaderOnly` adds context that layout gives sighted users. It occupies no space. */
export const ScreenReaderOnlyNote: Story = {
  render: () => (
    <View style={{gap: 8}}>
      <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
        <ThemedText>Invoice 1042</ThemedText>
        <StatusPill tone="warning" label="Overdue" icon="schedule" />
        <ScreenReaderOnly>, payment required</ScreenReaderOnly>
      </View>
      <ThemedText>Screen reader note: the pill is followed by the hidden words "payment required". Nothing shifts on screen.</ThemedText>
    </View>
  ),
};
