import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {fn} from 'storybook/test';
import {CopyableText} from './CopyableText';
import {ThemedText, Rtl} from '../collections/StoryText';

const meta = {
  title: 'Core/CopyableText',
  component: CopyableText,
  args: {value: 'SUP-7F3K-92QX', label: 'Support ID', copyLabel: 'Copy', copiedLabel: 'Copied', onCopy: fn()},
  argTypes: {
    value: {control: 'text'},
    label: {control: 'text'},
    copyLabel: {control: 'text'},
    copiedLabel: {control: 'text'},
    failedLabel: {control: 'text'},
  },
} satisfies Meta<typeof CopyableText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Press the button: the icon becomes a check and a polite live region says "Copied" for three seconds. */
export const Default: Story = {};

/** With a narrow column or a large font the button wraps below the text instead of overflowing. */
export const WrapsAtNarrowWidth: Story = {
  args: {value: 'a3f9c2e1-7b4d-4c8e-9f21-0d6e5b8a1c34'},
  decorators: [(Story) => <View style={{width: 180}}><Story /></View>],
};

/** A value longer than the column breaks anywhere; the page never scrolls sideways. */
export const VeryLongValue: Story = {
  args: {value: 'ORD-2026-11-30-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'},
  decorators: [(Story) => <View style={{width: 240}}><Story /></View>],
};

/** `onCopy` returning false (or throwing) reports a failed copy; the live region says `failedLabel`. */
export const CopyFails: Story = {
  args: {onCopy: fn(() => false), failedLabel: 'Could not copy'},
  render: (args) => (
    <View style={{gap: 8}}>
      <CopyableText {...args} />
      <ThemedText>Press the button to hear "Could not copy" instead of "Copied".</ThemedText>
    </View>
  ),
};

export const WithoutLabel: Story = {args: {label: undefined}};

export const RightToLeft: Story = {render: (args) => <Rtl><CopyableText {...args} /></Rtl>};
