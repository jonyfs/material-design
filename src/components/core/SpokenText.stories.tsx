import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, within} from 'storybook/test';
import {SpokenText, ScreenReaderOnly} from './SpokenText';
import {StatusPill} from './StatusPill';
import {ThemedText} from '../collections/StoryText';

const meta = {
  title: 'Core/SpokenText',
  tags: ['autodocs'],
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
  play: async ({canvasElement, step}) => {
    /* The text a screen reader can reach is the text outside aria-hidden. This is a DOM proxy for the
       accessibility tree, not a screen-reader run: it proves the shown text is hidden and the spoken text
       is exposed exactly once. */
    const exposed = (root: HTMLElement) => {
      const out: string[] = [];
      const walk = (n: Node) => {
        if (n.nodeType === Node.TEXT_NODE) { if (n.textContent?.trim()) out.push(n.textContent.trim()); return; }
        if (n.nodeType !== Node.ELEMENT_NODE) return;
        if ((n as Element).getAttribute('aria-hidden') === 'true') return;
        n.childNodes.forEach(walk);
      };
      walk(root);
      return out;
    };
    const el = within(canvasElement).getByText('13:05').parentElement as HTMLElement;
    await step('the shown text is aria-hidden', async () => {
      await expect(within(canvasElement).getByText('13:05').getAttribute('aria-hidden')).toBe('true');
    });
    await step('the only exposed text inside the component is the spoken one, once', async () => {
      await expect(exposed(el)).toEqual(['one oh five PM']);
      await expect(exposed(el)).not.toContain('13:05'); // negative control
    });
    await step('the spoken node takes no room', async () => {
      const box = within(canvasElement).getByText('one oh five PM').getBoundingClientRect();
      await expect(box.width).toBeLessThanOrEqual(1);
      await expect(box.height).toBeLessThanOrEqual(1);
    });
  },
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
