import React from 'react';
import {View, Text} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';
import {SnackbarHost, useSnackbar} from './SnackbarHost';

const meta = {
  title: 'Collections/SnackbarHost',
  tags: ['autodocs'],
  component: SnackbarHost,
  args: {duration: 6000, closeLabel: 'Close', inline: false},
  argTypes: {
    duration: {control: 'number'},
    closeLabel: {control: 'text'},
    inline: {control: 'boolean'},
  },
} satisfies Meta<typeof SnackbarHost>;

export default meta;
type Story = StoryObj<typeof meta>;

function Note({children}: {children: React.ReactNode}) {
  const {colors, typescale} = useTheme();
  return <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{children}</Text>;
}

/** The host is the positioning context, so the frame needs a height. */
const Frame = ({children, args}: {children: React.ReactNode; args: React.ComponentProps<typeof SnackbarHost>}) => (
  <View style={{height: 360}}>
    <SnackbarHost {...args}>
      <View style={{gap: 12, alignItems: 'flex-start'}}>{children}</View>
    </SnackbarHost>
  </View>
);

function Basic() {
  const sb = useSnackbar();
  return (
    <>
      <Button onPress={() => sb.show({message: 'Conversation archived', tone: 'info', action: {label: 'Undo', onPress: () => sb.show({message: 'Archive undone', tone: 'success'})}})}>Archive (with Undo)</Button>
      <Button variant="tonal" onPress={() => sb.show({message: 'Saved', tone: 'success'})}>Save</Button>
      <Button variant="tonal" onPress={() => sb.show({message: 'Could not sync your changes. Check your connection and try again.', tone: 'error', multiline: true, showClose: true, action: {label: 'Retry'}})}>Fail to sync</Button>
      <Button variant="text" onPress={() => sb.clear()}>Clear</Button>
    </>
  );
}

/** One snackbar at a time. Press Save, then Fail to sync: the error replaces the confirmation. */
export const Default: Story = {render: (args) => <Frame args={args}><Basic /></Frame>};

function Burst() {
  const sb = useSnackbar();
  return (
    <>
      <Button onPress={() => {
        sb.show({id: 'c', message: '3 Low storage (warning)', tone: 'warning'});
        sb.show({id: 'a', message: '1 Saved (success)', tone: 'success'});
        sb.show({id: 'b', message: '2 Reminder (info)', tone: 'info'});
        sb.show({id: 'd', message: '4 Another save (success)', tone: 'success'});
      }}>Queue four messages</Button>
      <Note>The warning shows first; the rest wait and then show by priority, then arrival: Reminder (info), Saved (success), Another save (success). Each stays for the host duration.</Note>
    </>
  );
}
/** Waiting messages are ordered by priority, then arrival. */
export const PriorityOrder: Story = {args: {duration: 2500}, render: (args) => <Frame args={args}><Burst /></Frame>};

function Same() {
  const sb = useSnackbar();
  const n = React.useRef(0);
  return (
    <>
      <Button onPress={() => sb.show({id: 'upload', message: `Uploading... ${(n.current += 20)}%`, tone: 'info', duration: 3000})}>Add 20%</Button>
      <Note>The same id updates the visible message in place and restarts its timer; there is never a duplicate.</Note>
    </>
  );
}
export const UpdatesInPlace: Story = {render: (args) => <Frame args={args}><Same /></Frame>};

function Persistent() {
  const sb = useSnackbar();
  return (
    <>
      <Button onPress={() => sb.show({message: 'You are offline. Changes will sync later.', tone: 'warning', duration: null, showClose: true})}>Go offline</Button>
      <Note>`duration: null` keeps the message until it is closed or replaced.</Note>
    </>
  );
}
export const PersistentWithClose: Story = {render: (args) => <Frame args={args}><Persistent /></Frame>};

function Screen({name}: {name: string}) {
  const sb = useSnackbar(name);
  return (
    <>
      <Button variant="tonal" onPress={() => sb.show({message: `Booked a desk from the ${name} screen`, tone: 'success', duration: null, action: {label: 'Undo'}})}>Book (scoped to {name})</Button>
    </>
  );
}
function Scoped() {
  const [screen, setScreen] = React.useState<'book' | 'mine'>('book');
  return (
    <>
      <View style={{flexDirection: 'row', gap: 8}}>
        <Button variant={screen === 'book' ? 'filled' : 'outlined'} onPress={() => setScreen('book')}>Book screen</Button>
        <Button variant={screen === 'mine' ? 'filled' : 'outlined'} onPress={() => setScreen('mine')}>Mine screen</Button>
      </View>
      <Screen key={screen} name={screen} />
      <Note>The message is scoped to its screen: switch screens and it is dropped, so an old Undo never lingers.</Note>
    </>
  );
}
export const ScopedToScreen: Story = {render: (args) => <Frame args={args}><Scoped /></Frame>};

function One({text, action, duration}: {text: string; action?: boolean; duration?: number}) {
  const sb = useSnackbar();
  return <Button onPress={() => sb.show({message: text, tone: 'info', ...(duration ? {duration} : null), ...(action ? {action: {label: 'Undo'}} : null)})}>Show</Button>;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The timer pauses while the pointer is over the message and resumes with the time that was left. */
export const PausesOnHover: Story = {
  args: {duration: 1200},
  render: (args) => <Frame args={args}><One text="Hold the pointer here" /></Frame>,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {name: 'Show'}));
    const msg = await canvas.findByText('Hold the pointer here');
    await step('hovered: still there well past the duration', async () => {
      await userEvent.hover(msg);
      await sleep(2200);
      await expect(canvas.queryByText('Hold the pointer here')).not.toBeNull();
    });
    await step('pointer leaves: it goes after the remaining time (negative control: it does go)', async () => {
      await userEvent.unhover(msg);
      await waitFor(() => expect(canvas.queryByText('Hold the pointer here')).toBeNull(), {timeout: 3000});
    });
  },
};

/** Focus inside the snackbar (its action) pauses the timer too. */
export const PausesOnFocus: Story = {
  args: {duration: 1200},
  render: (args) => <Frame args={args}><One text="Focus the Undo action" action duration={1200} /></Frame>,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {name: 'Show'}));
    await canvas.findByText('Focus the Undo action');
    await step('focused action: the message outlives the 1.2 s duration', async () => {
      canvas.getByRole('button', {name: 'Undo'}).focus();
      await sleep(2200);
      await expect(canvas.queryByText('Focus the Undo action')).not.toBeNull();
    });
    await step('Escape dismisses it', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByText('Focus the Undo action')).toBeNull());
    });
  },
};

/** Without an action the message goes after the host duration; the same duration is stretched to 10 s when it has an action. */
export const ActionStaysLonger: Story = {
  args: {duration: 800},
  render: (args) => <Frame args={args}><One text="Plain message" /><One text="Message with Undo" action /></Frame>,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const [plain, withAction] = canvas.getAllByRole('button', {name: 'Show'});
    await userEvent.click(plain);
    await canvas.findByText('Plain message');
    await waitFor(() => expect(canvas.queryByText('Plain message')).toBeNull(), {timeout: 3000});
    await userEvent.click(withAction);
    await canvas.findByText('Message with Undo');
    await sleep(2000);
    await expect(canvas.queryByText('Message with Undo')).not.toBeNull();
  },
};

/** Escape belongs to whatever has focus: with focus on the page, and not on the snackbar, it does not dismiss the message. */
export const EscapeIgnoredElsewhere: Story = {
  args: {duration: 6000},
  render: (args) => <Frame args={args}><One text="Escape does not close me from here" /></Frame>,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {name: 'Show'}));
    await canvas.findByText('Escape does not close me from here');
    await step('Escape with focus on the page leaves it', async () => {
      await userEvent.keyboard('{Escape}');
      await sleep(300);
      await expect(canvas.queryByText('Escape does not close me from here')).not.toBeNull();
    });
    await step('Escape while the pointer is over it dismisses it (negative control)', async () => {
      await userEvent.hover(canvas.getByText('Escape does not close me from here'));
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByText('Escape does not close me from here')).toBeNull());
    });
  },
};
