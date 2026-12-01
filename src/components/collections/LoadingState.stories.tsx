import React from 'react';
import {View, Text} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';
import {List, ListItem} from './List';
import {Skeleton} from './Skeleton';
import {LoadingState, ErrorState} from './LoadingState';

const meta = {
  title: 'Collections/LoadingState',
  tags: ['autodocs'],
  component: LoadingState,
  args: {state: 'loading', slowAfterMs: 8000, onRetry: fn()},
  argTypes: {
    state: {control: 'select', options: ['loading', 'error', 'ready']},
    slowAfterMs: {control: 'number'},
  },
} satisfies Meta<typeof LoadingState>;

export default meta;
type Story = StoryObj<typeof meta>;

function Rows() {
  return (
    <List>
      <ListItem headline="Quarterly planning" supporting="Ana Ribeiro" />
      <ListItem headline="Design review notes" supporting="Marcus Lee" />
      <ListItem headline="Invoice 1042" supporting="Priya Nair" />
    </List>
  );
}

/** A skeleton shaped like the list that will replace it. */
function ListSkeleton() {
  return (
    <View style={{gap: 16, padding: 16}}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={{flexDirection: 'row', gap: 16, alignItems: 'center'}}>
          <Skeleton variant="circle" width={40} />
          <View style={{flex: 1}}><Skeleton variant="text" lines={2} /></View>
        </View>
      ))}
    </View>
  );
}

/** The first phase: a skeleton and a "Loading" status. The state starts a clock that turns it slow. */
export const Default: Story = {render: (args) => <LoadingState {...args}><Rows /></LoadingState>};

/** Shaped like the content it replaces. */
export const CustomSkeleton: Story = {render: (args) => <LoadingState {...args} skeleton={<ListSkeleton />}><Rows /></LoadingState>};

/** `slowAfterMs` is 1.5s here: a warning banner with Retry appears and the status region says it is taking longer. */
export const Slow: Story = {args: {slowAfterMs: 1500}, render: (args) => <LoadingState {...args}><Rows /></LoadingState>};

export const Error: Story = {args: {state: 'error'}, render: (args) => <LoadingState {...args}><Rows /></LoadingState>};
export const Ready: Story = {args: {state: 'ready'}, render: (args) => <LoadingState {...args}><Rows /></LoadingState>};

/** `slowAfterMs: 0` turns the slow phase off. */
export const NoSlowPhase: Story = {args: {slowAfterMs: 0}, render: (args) => <LoadingState {...args}><Rows /></LoadingState>};

/** A real flow: Retry starts a new request that fails twice before it succeeds. Words are props, so a localised page passes `labels`. */
function Flow() {
  const {colors, typescale} = useTheme();
  const [state, setState] = React.useState<'loading' | 'error' | 'ready'>('error');
  const tries = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const load = () => {
    setState('loading');
    tries.current += 1;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState(tries.current >= 3 ? 'ready' : 'error'), 2200);
  };
  return (
    <View style={{gap: 12}}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Attempt {tries.current}. The third attempt succeeds.</Text>
      <Button variant="outlined" onPress={() => { tries.current = 0; load(); }}>Start over</Button>
      <LoadingState state={state} onRetry={load} slowAfterMs={1500}><Rows /></LoadingState>
    </View>
  );
}
export const RetryFlow: Story = {
  render: () => <Flow />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const region = canvasElement.querySelector('[aria-label="Page content"]') as HTMLElement;
    const status = canvasElement.querySelector('[role="status"]') as HTMLElement;
    await step('starts in the error state', async () => {
      await expect(canvas.getByRole('button', {name: 'Retry'})).toBeTruthy();
    });
    await step('Retry unmounts the button; focus lands on the page region, not on the body', async () => {
      await userEvent.click(canvas.getByRole('button', {name: 'Retry'}));
      await waitFor(() => expect(document.activeElement).toBe(region));
      await expect(document.activeElement).not.toBe(document.body); // negative control
      await expect(status.textContent).toBe('Loading');
    });
  },
};

export const ErrorStateOnly: Story = {render: () => <ErrorState onRetry={fn()} />};
export const ErrorStateCompact: Story = {render: () => <ErrorState compact headline="Could not load comments" body="Try again in a moment." onRetry={fn()} />};
