import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, within} from 'storybook/test';
import {Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {AppShell, type AppSection} from './AppShell';
import {AppFrame, appArgs, appArgTypes, appParameters} from './AppStory';
import type {Device} from './core';

function Screen({label}: {label: string}) {
  const {colors, typescale} = useTheme();
  return <Text style={[typescale.bodyLarge, {color: colors.onSurface, padding: 16}]}>{label} screen</Text>;
}

const sections: AppSection[] = [
  {id: 'inbox', label: 'Inbox', icon: 'inbox', screen: () => <Screen label="Inbox" />, fab: {icon: 'edit', label: 'Compose', onPress: () => {}}},
  {id: 'sent', label: 'Sent', icon: 'send', screen: () => <Screen label="Sent" />},
  {id: 'drafts', label: 'Drafts', icon: 'draft', screen: () => <Screen label="Drafts" />},
];

/** Regression fixture for the rail inside AppShell: Tab reaches the first destination, ArrowDown moves focus to the next. */
function ShellApp() {
  return <AppShell name="Mail" sections={sections} width={768} />;
}

const meta = {
  title: 'Apps/Foundation/AppShell',
  tags: ['autodocs'],
  parameters: {...appParameters, docs: {...appParameters.docs, description: {component: 'AppShell with a WideNavigationRail (medium width). Keyboard focus follows the rail roving tabindex: Tab to a destination, Arrow keys move between destinations.'}}},
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><ShellApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;

/** Tab to the first rail destination, then ArrowDown must move focus to the next one. */
export const Default: Story = {
  args: {device: 'tablet'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    // The shell swaps its navigation once after mount (first measured width), so the node is looked up again
    // after the Tab loop; a reference taken before the swap is detached and never gets focus.
    const inboxNow = () => c.getByRole('button', {name: 'Inbox'});
    await settleLayout();
    for (let i = 0; i < 10 && document.activeElement !== inboxNow(); i++) await userEvent.tab();
    await expect(inboxNow()).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(await c.findByRole('button', {name: 'Sent'})).toHaveFocus();
  },
};

export const Phone: Story = {args: {device: 'phone'}};
/** The shell swaps its navigation once after mount; wait for that swap to finish before the test reads focus order. */
const settleLayout = () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

export const Desktop: Story = {
  args: {device: 'desktop'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    // The shell swaps its navigation once after mount (first measured width), so the node is looked up again
    // after the Tab loop; a reference taken before the swap is detached and never gets focus.
    const inboxNow = () => c.getByRole('button', {name: 'Inbox'});
    // Start from the page: a focus left by an earlier story in this browser page can sit past Inbox, and 10 tabs then run out.
    (document.activeElement as HTMLElement | null)?.blur();
    await settleLayout();
    for (let i = 0; i < 10 && document.activeElement !== inboxNow(); i++) await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect(await c.findByRole('button', {name: 'Sent'})).toHaveFocus();
  },
};
