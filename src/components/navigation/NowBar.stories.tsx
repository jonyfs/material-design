import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, waitFor, within} from 'storybook/test';
import {Animated, ScrollView, Text, View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {expectHydrates} from '../../testing/expectHydrates';
import {expectAllTargets} from '../../testing/expectHitTarget';
import {holdExit} from '../../testing/holdExit';
import {Button} from '../buttons/Button';
import {Snackbar} from '../collections/Snackbar';
import {Icon} from '../core/Icon';
import {NavigationBar} from './NavigationBar';
import {NowBar} from './NowBar';

const START = Date.UTC(2026, 11, 23, 13, 31, 0);
const after = (minutes: number) => () => START + minutes * 60_000;

const meta = {
  title: 'Navigation/NowBar',
  tags: ['autodocs'],
  component: NowBar,
  args: {open: true, label: 'Now', title: 'Alex', since: START, now: after(16), onPress: fn(), action: {label: 'Finish', onPress: fn()}},
  argTypes: {
    open: {control: 'boolean'},
    detail: {control: 'text'},
    icon: {control: 'text'},
    bottomInset: {control: {type: 'number', min: 0, max: 48}},
  },
} satisfies Meta<typeof NowBar>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (n: Element) => n.getBoundingClientRect();

export const Default: Story = {
  play: async ({canvas, canvasElement, args, userEvent, step}) => {
    await step('a named region with two separate controls', async () => {
      const bar = canvas.getByRole('region', {name: 'Now'});
      await expect(within(bar).getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Now, Alex, 16 min', 'Finish']);
      await expect(bar.querySelector('[aria-live]')).toBeNull();
    });
    await step('the text opens the job, the button acts on it', async () => {
      await userEvent.click(canvas.getByText('Alex'));
      await expect(args.onPress).toHaveBeenCalledTimes(1);
      await expect(args.action!.onPress).not.toHaveBeenCalled();
      await userEvent.click(canvas.getByRole('button', {name: 'Finish'}));
      await expect(args.action!.onPress).toHaveBeenCalledTimes(1);
      await expect(args.onPress).toHaveBeenCalledTimes(1);
    });
    await step('the action is centred in the row', async () => {
      const mid = (n: Element) => box(n).top + box(n).height / 2;
      const [job, action] = canvas.getAllByRole('button');
      await expect(Math.abs(mid(job!) - mid(action!))).toBeLessThanOrEqual(1);
    });
    await step('48 dp targets that do not overlap', () => expectAllTargets(canvasElement));
  },
};

/** Before something starts: a text of your own in place of the minutes. */
export const Upcoming: Story = {
  args: {label: 'Today 10:30', title: 'Cut and beard', detail: 'in 1 h 55', icon: 'schedule', action: {label: 'Directions', icon: 'directions', onPress: fn()}},
};
/** Nothing to open: the text is text, not a disabled button. */
export const TextOnly: Story = {
  args: {onPress: undefined, action: undefined} as unknown as Partial<Story['args']>,
  play: async ({canvas}) => { await expect(canvas.queryAllByRole('button')).toHaveLength(0); },
};
/** Every word is the caller's. */
export const CustomWords: Story = {
  args: {label: 'In the chair', formatElapsed: (m) => `for ${m} minutes`, regionLabel: 'Visit in progress', action: {label: 'Close', accessibilityLabel: 'Close the visit of Alex', onPress: fn()}},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('region', {name: 'Visit in progress'})).toBeVisible();
    await expect(canvas.getByRole('button', {name: 'In the chair, Alex, for 16 minutes'})).toBeVisible();
    await expect(canvas.getByRole('button', {name: 'Close the visit of Alex'})).toBeVisible();
  },
};
/** At 320 dp a long name takes a second line; the action stays whole, in the row. */
export const LongNameNarrow: Story = {
  args: {title: 'Alexandria Montgomery', now: after(125)},
  decorators: [(Story) => <View testID="phone" style={{width: 320}}><Story /></View>],
  play: async ({canvas}) => {
    const phone = box(canvas.getByTestId('phone')), action = box(canvas.getByRole('button', {name: 'Finish'}));
    await expect(action.right).toBeLessThanOrEqual(phone.right);
    await expect(box(canvas.getByRole('region')).height, 'two lines of text at most').toBeLessThanOrEqual(60);
    await expect(box(canvas.getByText(/^Alexandria/)).right).toBeLessThanOrEqual(action.left);
    await expect(canvas.getByRole('button', {name: /^Now/}).scrollWidth).toBeLessThanOrEqual(phone.width);
  },
};
/** A longer one takes the lines it needs: a name is never cut. */
export const VeryLongName: Story = {
  args: {title: 'Alexandria Montgomery-Fitzgerald of Harbour District', now: after(125)},
  decorators: LongNameNarrow.decorators!,
  play: async ({canvas}) => {
    const bar = box(canvas.getByRole('region')), name = canvas.getByText(/^Alexandria/);
    await expect(name).toHaveTextContent('Harbour District');
    await expect(getComputedStyle(name.parentElement!).textOverflow).not.toBe('ellipsis');
    await expect(box(canvas.getByText('125 min')).bottom).toBeLessThanOrEqual(bar.bottom);
  },
};
/** A long action wraps or shortens inside its half: the title keeps the other half and nothing leaves the bar. */
export const LongAction: Story = {
  args: {title: 'Alexandria', action: {label: 'Finish the appointment now', onPress: fn()}},
  decorators: [(Story) => <View testID="phone" style={{width: 180}}><Story /></View>],
  play: async ({canvas}) => {
    const phone = box(canvas.getByTestId('phone')), [job, action] = canvas.getAllByRole('button').map(box);
    await expect(action!.right).toBeLessThanOrEqual(phone.right);
    await expect(job!.width).toBeGreaterThanOrEqual(60);
  },
};
/** The spoken text can be replaced on a bar that opens nothing, too. */
export const TextOnlySpoken: Story = {
  args: {onPress: undefined, action: undefined, accessibilityLabel: 'Now, Alex, for 16 minutes'} as unknown as Partial<Story['args']>,
  play: async ({canvas}) => {
    await expect(canvas.getByText('Now, Alex, for 16 minutes')).toBeInTheDocument();
    await expect(canvas.getByText('Alex').closest('[aria-hidden="true"]')).not.toBeNull();
  },
};
export const LargeText: Story = {globals: {textScale: '2'}, decorators: [(Story) => <View style={{width: 200}}><Story /></View>]};
export const Dark: Story = {globals: {mode: 'dark'}};
export const HighContrast: Story = {globals: {contrast: 'high'}};
export const HighContrastDark: Story = {globals: {contrast: 'high', mode: 'dark'}};
export const RightToLeft: Story = {
  globals: {direction: 'rtl'},
  play: async ({canvas}) => { await expect(box(canvas.getByText('Alex')).left).toBeGreaterThan(box(canvas.getByRole('button', {name: 'Finish'})).right); },
};

function Phone({children, message}: {children: React.ReactNode; message?: string}) {
  const {colors, typescale} = useTheme();
  return (
    <View testID="phone" style={{width: 360, maxWidth: '100%', height: 480, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.outlineVariant}}>
      <View style={{flex: 1}}>
        <ScrollView tabIndex={0} accessibilityLabel="Clients" contentContainerStyle={{padding: 16, gap: 12}}>
          {Array.from({length: 20}, (_, i) => <Text key={i} style={[typescale.bodyLarge, {color: colors.onSurface}]}>{`Client ${i + 1}`}</Text>)}
        </ScrollView>
        {message ? <Snackbar open>{message}</Snackbar> : null}
      </View>
      {children}
      <NavigationBar activeKey="clients" destinations={[
        {key: 'home', label: 'Home', icon: <Icon name="home" />}, {key: 'day', label: 'Day', icon: <Icon name="calendar_month" />}, {key: 'clients', label: 'Clients', icon: <Icon name="group" />},
      ]} />
    </View>
  );
}

/** In its place: under the content, above the navigation bar, and a snackbar opens above it. */
export const AboveNavigation: Story = {
  render: (args) => <Phone message="Client saved"><NowBar {...args} /></Phone>,
  play: async ({canvas}) => {
    const bar = box(canvas.getByRole('region', {name: 'Now'}));
    await expect(box(canvas.getByRole('navigation')).top).toBeGreaterThanOrEqual(bar.bottom - 0.5);
    await expect(box(await canvas.findByText('Client saved')).bottom).toBeLessThanOrEqual(bar.top);
  },
};

/** Closed, it takes no room. On its way out it keeps its words, and nobody can use it. */
export const OpenAndClose: Story = {
  render: function Render(args) {
    const [on, setOn] = React.useState(true);
    return (
      <Phone>
        <Button variant="text" onPress={() => setOn(!on)}>{on ? 'End it' : 'Start it'}</Button>
        <NowBar {...args} open={on} title={on ? args.title : ''} />
      </Phone>
    );
  },
  play: async ({canvas, canvasElement, args, userEvent}) => {
    const bar = canvas.getByRole('region', {name: 'Now'});
    const hold = holdExit(Animated);
    try {
      await userEvent.click(canvas.getByRole('button', {name: 'End it'}));
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await expect(bar).toHaveTextContent('Alex');
      await expect(canvas.queryByRole('region', {name: 'Now'})).toBeNull();
      const r = box(bar);
      await expect(bar.contains(document.elementFromPoint(r.left + 60, r.top + r.height / 2))).toBe(false);
      const finish = within(bar).getByText('Finish').closest<HTMLElement>('button, [role="button"]')!;
      finish.focus();
      await expect(document.activeElement, 'the keyboard reaches the leaving bar').not.toBe(finish);
      await expect(args.onPress).not.toHaveBeenCalled();
      hold.release();
      await waitFor(() => expect(canvasElement.contains(bar)).toBe(false));
    } finally { hold.restore(); }
    await userEvent.click(canvas.getByRole('button', {name: 'Start it'}));
    await expect(await canvas.findByRole('region', {name: 'Now'})).toBeVisible();
  },
};

/** The minutes are the device's, so a server leaves them out and the page still hydrates. */
export const ServerMarkup: Story = {
  play: async ({args}) => {
    const {container, markup, unmount} = await expectHydrates(<NowBar {...args} now={after(3)} />, <NowBar {...args} now={after(20)} />);
    try {
      await expect(markup).toContain('Alex');
      await expect(markup).not.toContain(' min');
      await waitFor(() => expect(container).toHaveTextContent('20 min'));
    } finally { unmount(); }
  },
};
