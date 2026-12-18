import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {CopyableText} from './CopyableText';
import {ThemedText, Rtl} from '../collections/StoryText';
import {expectTabOrder, expectFocusKeptOnEnter} from '../../testing/expectKeyboardFocus';

/**
 * Replaces the browser clipboard for one story and restores it afterwards, so the result does not depend on the
 * machine (headless Chromium may or may not have clipboard permission). `navigator.clipboard` is defined on
 * `navigator` itself, which shadows the prototype getter; deleting it restores the original.
 */
function stubClipboard(works: boolean) {
  const own = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const exec = document.execCommand;
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: {writeText: () => (works ? Promise.resolve() : Promise.reject(new Error('denied')))},
  });
  document.execCommand = () => works;
  return () => {
    if (own) Object.defineProperty(navigator, 'clipboard', own);
    else delete (navigator as unknown as {clipboard?: unknown}).clipboard;
    document.execCommand = exec;
  };
}

const meta = {
  title: 'Core/CopyableText',
  tags: ['autodocs'],
  component: CopyableText,
  args: {value: 'SUP-7F3K-92QX', label: 'Support ID', copyLabel: 'Copy', copiedLabel: 'Copied', onCopy: fn(() => true)},
  argTypes: {
    value: {control: 'text'},
    label: {control: 'text'},
    copyLabel: {control: 'text'},
    copiedLabel: {control: 'text'},
    failedLabel: {control: 'text'},
  },
  beforeEach: () => stubClipboard(true),
} satisfies Meta<typeof CopyableText>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Press the button: the icon becomes a check and a polite live region says "Copied" for three seconds. */
export const Default: Story = {
  play: async ({canvasElement, args, step}) => {
    const canvas = within(canvasElement);
    const status = canvasElement.querySelector('[role="status"]') as HTMLElement;
    await step('the live region exists before the copy and is empty', async () => {
      await expect(status).not.toBeNull();
      await expect(status.getAttribute('aria-live')).toBe('polite');
      await expect(status.textContent).toBe('');
    });
    await step('#225: Tab reaches the copy button with a visible indicator; Enter copies and keeps focus there', async () => {
      const button = canvas.getByRole('button', {name: 'Copy Support ID'});
      await expectTabOrder(canvasElement, [button]);
      await expectFocusKeptOnEnter(button);
      await waitFor(() => expect(status.textContent).toBe('Copied'));
      button.blur();
    });
    await step('pressing the button announces "Copied" in that same region', async () => {
      await userEvent.click(canvas.getByRole('button', {name: 'Copy Support ID'}));
      await waitFor(() => expect(status.textContent).toBe('Copied'));
      await expect(status.textContent).not.toBe('Could not copy'); // negative control
      await expect(args.onCopy).toHaveBeenCalledWith('SUP-7F3K-92QX');
    });
  },
};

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
  // The web copy WORKS here (stubbed), so only onCopy returning false can make this fail: that is the branch under test.
  args: {onCopy: fn(() => false), failedLabel: 'Could not copy'},
  render: (args) => (
    <View style={{gap: 8}}>
      <CopyableText {...args} />
      <ThemedText>Press the button to hear "Could not copy" instead of "Copied".</ThemedText>
    </View>
  ),
  play: async ({canvasElement}) => {
    const status = canvasElement.querySelector('[role="status"]') as HTMLElement;
    const button = within(canvasElement).getByRole('button', {name: 'Copy Support ID'});
    /* #225: a failed copy from the keyboard keeps focus on the button, with a visible indicator. */
    await expectTabOrder(canvasElement, [button]);
    await expectFocusKeptOnEnter(button);
    await waitFor(() => expect(status.textContent).toBe('Could not copy'));
    button.blur();
    await userEvent.click(button);
    await waitFor(() => expect(status.textContent).toBe('Could not copy'));
    await expect(status.textContent).not.toBe('Copied'); // negative control
  },
};

/** A callback that returns nothing cannot vouch for a web copy that failed: with no clipboard the region says "Could not copy". */
export const VoidCallbackAfterFailedWebCopy: Story = {
  args: {onCopy: fn()},
  render: (args) => <CopyableText {...args} />,
  beforeEach: () => stubClipboard(false),
  play: async ({canvasElement, args}) => {
    const status = canvasElement.querySelector('[role="status"]') as HTMLElement;
    const button = within(canvasElement).getByRole('button', {name: 'Copy Support ID'});
    /* #225: Tab reaches the button with a visible indicator, and the failed copy keeps focus there. */
    await expectTabOrder(canvasElement, [button]);
    await expectFocusKeptOnEnter(button);
    button.blur();
    await userEvent.click(button);
    await waitFor(() => expect(status.textContent).toBe('Could not copy'));
    await expect(args.onCopy).toHaveBeenCalled();
    await expect(status.textContent).not.toBe('Copied');
  },
};

export const WithoutLabel: Story = {args: {label: undefined}};

export const RightToLeft: Story = {render: (args) => <Rtl><CopyableText {...args} /></Rtl>};
