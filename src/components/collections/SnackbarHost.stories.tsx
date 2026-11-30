import React from 'react';
import {View, Text} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';
import {SnackbarHost, useSnackbar} from './SnackbarHost';

const meta = {
  title: 'Collections/SnackbarHost',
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
