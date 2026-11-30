import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from '../buttons/Button';
import {Countdown, ElapsedTimer} from './Countdown';

const meta = {
  title: 'Collections/Countdown',
  component: Countdown,
  args: {endsAt: 0, duration: 120000, warnBelow: 30},
  argTypes: {
    warnBelow: {control: 'number'},
    duration: {control: 'number'},
  },
} satisfies Meta<typeof Countdown>;

export default meta;
type Story = StoryObj<typeof meta>;

function Running({ms, ...rest}: {ms: number} & Partial<React.ComponentProps<typeof Countdown>>) {
  const [end, setEnd] = React.useState(() => Date.now() + ms);
  return (
    <View style={{gap: 12}}>
      <Countdown {...rest} endsAt={end} duration={ms} />
      <Button variant="tonal" onPress={() => setEnd(Date.now() + ms)}>Restart</Button>
    </View>
  );
}

export const Default: Story = {render: (args) => <Running {...args} ms={120000} />};
export const Warning: Story = {render: (args) => <Running {...args} ms={20000} />};
export const Expiring: Story = {render: (args) => <Running {...args} ms={5000} />};
export const Elapsed: Story = {render: () => <ElapsedTimer since={Date.now() - 7 * 60000} />};
/** `labels.timeUp` replaces the words announced when the countdown reaches zero. */
export const CustomLabels: Story = {render: (args) => <Running {...args} ms={3000} labels={{timeUp: 'Hold released'}} />};
/** `since` counts UP from a start time with the same format and icon. It says "N minutes elapsed" once a minute and has no expiry. */
export const CountUp: Story = {
  args: {endsAt: undefined},
  render: (args) => {
    const [start] = React.useState(() => Date.now() - 125000);
    return <Countdown {...args} since={start} />;
  },
};
