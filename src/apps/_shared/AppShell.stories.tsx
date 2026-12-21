import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../../components/buttons/Button';
import {Dialog} from '../../components/collections/Dialog';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {AppShell, useAppNav, type AppSection} from './AppShell';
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

/** A section that opens a detail, and a detail that opens a dialog (or shows one from its first render). */
function BackInbox() {
  const nav = useAppNav();
  return (
    <>
      <Screen label="Inbox" />
      <Button onPress={() => nav.push({screen: 'message', title: 'Message'})}>Open message</Button>
      <Button onPress={() => nav.push({screen: 'message', title: 'Message', params: {asking: true}})}>Delete message</Button>
    </>
  );
}
function BackMessage({route}: {route: {params?: Record<string, unknown>}}) {
  const [asking, setAsking] = React.useState(!!route.params?.asking);
  return (
    <>
      <Screen label="Message" />
      <Button onPress={() => setAsking(true)}>Ask to delete</Button>
      <Dialog open={asking} headline="Delete message?" onDismiss={() => setAsking(false)}
        actions={<Button variant="text" onPress={() => setAsking(false)}>Keep message</Button>}>
        This cannot be undone.
      </Dialog>
    </>
  );
}
const backSections: AppSection[] = [{id: 'inbox', label: 'Inbox', icon: 'inbox', screen: BackInbox}, ...sections.slice(1)];
const backScreens = {message: BackMessage};

const backPlay = (openButton: string, openDialog: boolean, pane = false): Story['play'] => async ({canvasElement, step}) => {
  const c = within(canvasElement);
  await settleLayout();
  await expect(pressHardwareBack()).toBe(false); // a section root leaves back to the system
  await userEvent.click(await c.findByRole('button', {name: openButton}));
  await c.findByText('Message screen');
  await expect(!!c.queryByRole('button', {name: 'Close detail', hidden: true})).toBe(pane); // the layout under test
  if (openDialog) await userEvent.click(c.getByRole('button', {name: 'Ask to delete'}));
  await c.findByRole('dialog', {name: 'Delete message?'});
  await step('the first press closes the dialog and keeps the detail', async () => {
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(c.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(c.getByText('Message screen')).toBeVisible();
  });
  await step('the second press closes the detail', async () => {
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(c.queryByText('Message screen')).toBeNull());
    await expect(c.getByText('Inbox screen')).toBeVisible();
  });
  await step('the third press is the system\'s again', async () => {
    await expect(pressHardwareBack()).toBe(false);
  });
};
const backRender = (args: {device: Device}) => (
  <AppFrame device={args.device}><AppShell name="Mail" sections={backSections} screens={backScreens} /></AppFrame>
);

/** Android's hardware back with a pushed detail and a dialog over it: the dialog first, then the detail, then the system. */
export const HardwareBack: Story = {
  args: {device: 'phone'},
  beforeEach: withHardwareBack,
  render: backRender,
  play: backPlay('Open message', true),
};

/** The dialog is open from the detail's first render, so both register in one commit: the dialog is still the top one. */
export const HardwareBackDialogOpensWithDetail: Story = {
  args: {device: 'phone'},
  beforeEach: withHardwareBack,
  render: backRender,
  play: backPlay('Delete message', false),
};

/** List-detail pane: back closes the pane, as its close button does, and the list stays. */
export const HardwareBackPane: Story = {
  args: {device: 'desktop'},
  beforeEach: withHardwareBack,
  render: backRender,
  play: backPlay('Open message', true, true),
};
