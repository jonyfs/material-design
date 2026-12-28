import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, waitFor, within} from 'storybook/test';
import {Button} from '../buttons/Button';
import {Countdown, ElapsedTimer} from './Countdown';

const meta = {
  title: 'Collections/Countdown',
  tags: ['autodocs'],
  component: Countdown,
  args: {endsAt: 0, duration: 120000, warnBelow: 30},
  argTypes: {
    warnBelow: {control: 'number'},
    /* Every story that draws a bar fixes its own length, to match the deadline it makes. */
    duration: {control: false},
    /* The stories that count down set their own deadline, and `since` beside a deadline is ignored. */
    endsAt: {control: false},
    since: {control: false},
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
export const Elapsed: Story = {parameters: {controls: {disable: true}}, render: () => <ElapsedTimer since={Date.now() - 7 * 60000} />};
/** `labels.timeUp` replaces the words announced when the countdown reaches zero. */
export const CustomLabels: Story = {
  argTypes: {labels: {control: false}},
  render: (args) => <Running {...args} ms={3000} labels={{timeUp: 'Hold released'}} />,
};
/* Counting up has no deadline: nothing warns or is announced at a mark, and the one label it reads is a function. */
const COUNT_UP = {warnBelow: {control: false}, announceAt: {control: false}, labels: {control: false}} as const;

/** `since` counts UP from a start time with the same format and icon. It says "N minutes elapsed" once a minute and has no expiry. */
export const CountUp: Story = {
  args: {endsAt: undefined},
  argTypes: COUNT_UP,
  render: (args) => {
    const [start] = React.useState(() => Date.now() - 125000);
    return <Countdown {...args} since={start} />;
  },
};

const FIXED = Date.UTC(2026, 10, 30, 12, 0, 0);

/** With an injected clock the output is exact: 125 s after the start reads 2:05 and says "2 minutes elapsed". */
export const CountUpFixedClock: Story = {
  args: {endsAt: undefined},
  argTypes: COUNT_UP,
  render: (args) => <Countdown {...args} since={FIXED - 125000} now={() => FIXED} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await step('shows elapsed m:ss', async () => {
      await expect(canvas.getByText('2:05')).toBeInTheDocument();
      // negative control: it is not counting down from a deadline
      await expect(canvas.queryByText('0:00')).toBeNull();
    });
    await step('the live region says the whole minutes elapsed', async () => {
      await expect(canvasElement.querySelector('[aria-live="polite"]')?.textContent).toBe('2 minutes elapsed');
    });
  },
};

/** An unusable `since` shows 0:00, never NaN, and warns once in the console. */
export const CountUpInvalidStart: Story = {
  args: {endsAt: undefined},
  argTypes: COUNT_UP,
  render: (args) => <Countdown {...args} since={0} now={() => FIXED} />,
  // The component warns once about the bad `since`; capture it here so the deliberate warning does not land in
  // the console of every page that loads this story, and assert it happened.
  beforeEach: () => {
    const original = console.warn;
    const spy = fn();
    console.warn = spy;
    (globalThis as {__countdownWarn?: unknown}).__countdownWarn = spy;
    return () => { console.warn = original; delete (globalThis as {__countdownWarn?: unknown}).__countdownWarn; };
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('0:00')).toBeInTheDocument();
    await expect(canvasElement.textContent).not.toMatch(/NaN/);
    await expect(canvasElement.querySelector('[aria-live="polite"]')?.textContent).toBe('');
    const spy = (globalThis as unknown as {__countdownWarn: ReturnType<typeof fn>}).__countdownWarn;
    await expect(spy).toHaveBeenCalledTimes(1);
    await expect(String(spy.mock.calls[0][0])).toMatch(/not a usable start time/);
  },
};

/** Counting down with the same injected clock: 90 s left reads 1:30. */
export const CountDownFixedClock: Story = {
  render: (args) => <Countdown {...args} endsAt={FIXED + 90000} duration={120000} now={() => FIXED} />,
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByText('1:30')).toBeInTheDocument();
  },
};

/* Every word replaced by a mark with no Latin letter, so any letter left over is a string the app cannot replace. */
const MARKS = {timeUp: '①', timeLeft: '②', elapsed: (minutes: number) => '③' + minutes};

function AllReplaced() {
  const [since, setSince] = React.useState(FIXED - 4 * 60000);
  const now = () => FIXED;
  return (
    <View style={{gap: 12}}>
      <Countdown endsAt={FIXED + 30000} duration={120000} now={now} icon={null} labels={MARKS} announce={(s) => '④' + s} />
      <Countdown endsAt={FIXED} duration={120000} now={now} icon={null} labels={MARKS} />
      <Countdown since={FIXED - 125000} now={now} icon={null} labels={MARKS} />
      <ElapsedTimer since={since} now={now} format={(m) => String(m)} labels={{elapsed: MARKS.elapsed}} />
      <Button accessibilityLabel="⑤" variant="tonal" onPress={() => setSince(FIXED - 5 * 60000)}>⑤</Button>
    </View>
  );
}

/** With every label replaced nothing on screen or announced is left in English. A new literal fails here. */
export const EveryStringReplaceable: Story = {
  parameters: {controls: {disable: true}},
  render: () => <AllReplaced />,
  play: async ({canvas, canvasElement, userEvent}) => {
    await userEvent.click(canvas.getByRole('button'));
    await waitFor(() => expect(canvasElement.textContent).toContain('③5'));
    for (const words of ['①', '③2', '④60']) await expect(canvasElement.textContent).toContain(words);
    const names = Array.from(canvasElement.querySelectorAll('*')).flatMap((node) =>
      ['aria-label', 'aria-valuetext', 'aria-description', 'title', 'alt'].map((a) => node.getAttribute(a) ?? ''));
    await expect(names.filter((n) => n === '②')).toHaveLength(2);
    await expect([canvasElement.textContent, ...names].join(' ')).not.toMatch(/[A-Za-z]/);
  },
};
