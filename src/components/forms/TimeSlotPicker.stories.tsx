import React from 'react';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {expect, fn, waitFor, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';
import {contrastRatio} from '../stateLayer-core.js';
import {FALLBACK_THEME} from '../../theme/ThemeContext';
import {state} from '../../theme/tokens.js';
import {TimeSlotPicker, type TimeSlotPickerProps} from './TimeSlotPicker';
import {Text, View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';

const slots = ['09:00', '09:30', '10:00', '10:30', '11:30', '13:00', '14:30', '15:00', '17:30', '18:00', '19:30'].map((t, i) => ({
  start: '2030-01-15T' + t + ':00Z',
  available: i % 4 !== 3,
}));

const meta = {
  title: 'Forms/TimeSlotPicker',
  tags: ['autodocs'],
  component: TimeSlotPicker,
  args: {slots, timeZone: 'UTC', locale: 'en-GB'},
  argTypes: {selectionMode: {control: 'inline-radio', options: ['follow', 'manual']}, timeZone: {control: 'select', options: ['UTC', 'America/Sao_Paulo', 'America/New_York']}, locale: {control: 'select', options: ['en-GB', 'en-US', 'pt-BR']}},
  render: (args) => {
    const [sel, setSel] = React.useState<string | undefined>(args.selected);
    React.useEffect(() => setSel(args.selected), [args.selected]);
    return <TimeSlotPicker {...args} selected={sel} onSelect={(start) => { setSel(start); args.onSelect?.(start); }} />;
  },
} satisfies Meta<typeof TimeSlotPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** A taken slot follows the M3 disabled tones with no root opacity (#210): its outline is on-surface at 12%
 *  on a sibling layer and its struck-through time is on-surface at 38%. */
export const Taken: Story = {
  decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const taken = (await within(canvasElement).findAllByRole('radio')).find((r) => r.getAttribute('aria-disabled') === 'true')!;
    const {content, container} = await expectDisabledTones(taken, {content: 1, container: 1});
    const on = toneOf(canvasElement, 'onSurface');
    await expect(getComputedStyle(content[0]).color).toBe(on);
    await expect(getComputedStyle(container[0]).borderTopColor).toBe(on);
  },
};
export const Preselected: Story = {args: {selected: slots[2].start}};
export const AmericanLocale: Story = {args: {locale: 'en-US'}};
export const ShopTimeZone: Story = {args: {timeZone: 'America/Sao_Paulo'}};
export const MorningAndAfternoonOnly: Story = {args: {slots: slots.slice(0, 8)}};
export const Empty: Story = {args: {slots: []}};
export const NothingFree: Story = {args: {slots: slots.map((s) => ({...s, available: false}))}};

const stopsIn = (radios: HTMLElement[]) => radios.filter((r) => r.getAttribute('tabindex') === '0');
/** The three parts of the day share one selection, so they are one radio group: one Tab stop, arrows run through every free time in reading order (skipping taken ones, across the headings) and select it. */
export const RovingFocus: Story = {
  args: {selected: slots[2]!.start},
  play: async ({canvas, userEvent, step}) => {
    const radios = canvas.getAllByRole('radio');
    const time = (t: string) => canvas.getByRole('radio', {name: t});
    await expect(canvas.getAllByRole('radiogroup')).toHaveLength(1);
    await expect(canvas.getByRole('radiogroup', {name: 'Start time'})).toBeVisible();
    await expect(canvas.getByRole('group', {name: 'Afternoon'})).toBeVisible();
    await step('the chosen time is the only tab stop', async () => {
      await expect(stopsIn(radios)).toEqual([time('10:00')]);
      await userEvent.tab();
      await expect(time('10:00')).toHaveFocus();
    });
    await step('arrows skip the taken 10:30 and cross into the afternoon', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect(time('11:30')).toHaveFocus();
      await userEvent.keyboard('{ArrowDown}');
      await expect(time('13:00')).toHaveFocus();
      await waitFor(() => expect(time('13:00')).toHaveAttribute('aria-checked', 'true'));
      await expect(radios.filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(1);
      await userEvent.keyboard('{ArrowUp}');
      await expect(time('11:30')).toHaveFocus();
    });
    await step('Home and End reach the first and last free times, and arrows wrap', async () => {
      await userEvent.keyboard('{End}');
      await expect(time('19:30')).toHaveFocus();
      await userEvent.keyboard('{ArrowRight}');
      await expect(time('09:00')).toHaveFocus();
    });
    await step('Tab leaves the whole picker', async () => {
      await userEvent.tab();
      await expect(radios).not.toContain(document.activeElement);
      await expect(stopsIn(radios)).toEqual([time('09:00')]);
    });
  },
};
/** With no choice yet, or a choice that has been taken since, Tab still enters on the first free time and selects nothing by itself. */
export const TabStopWithoutChoice: Story = {
  args: {slots: slots.map((s, i) => ({...s, available: i > 1})), selected: slots[0]!.start, onSelect: fn()},
  render: (args) => <TimeSlotPicker {...args} />,
  play: async ({args, canvas, userEvent}) => {
    await expect(stopsIn(canvas.getAllByRole('radio'))).toEqual([canvas.getByRole('radio', {name: '10:00'})]);
    await userEvent.tab();
    await expect(canvas.getByRole('radio', {name: '10:00'})).toHaveFocus();
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};
/** Focus landing on a taken time does not take the group's tab stop away. */
export const TakenSlotFocus: Story = {
  play: async ({canvas}) => {
    const radios = canvas.getAllByRole('radio');
    radios[3]!.focus();
    /* Let the focus handler's state update render before reading the tab stops. */
    await new Promise((r) => setTimeout(r, 50));
    await expect(stopsIn(radios)).toEqual([radios[0]]);
  },
};
/** A free time is outlined with the outline role, which reaches the 3:1 a control boundary needs. */
export const OutlineContrast: Story = {
  play: async ({canvas}) => {
    const border = getComputedStyle(canvas.getByRole('radio', {name: '09:00'})).borderTopColor;
    await expect(contrastRatio(border, FALLBACK_THEME.colors.surface)).toBeGreaterThanOrEqual(3);
  },
};
/** Web: a free time shows the shared hover, focus and pressed layer. */
export const StateLayers: Story = {
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: '09:30'}), {programmaticFocus: true}),
};
/** The chosen time shows it in the on-colour of its fill. */
export const StateLayersSelected: Story = {
  args: {selected: slots[2]!.start},
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: '10:00'}), {programmaticFocus: true}),
};
/** First and last times taken: Home, End and the arrows stay on the free ones. */
export const TakenAtTheEdges: Story = {
  args: {slots: slots.map((s, i) => ({...s, available: i > 0 && i < slots.length - 1 && i % 4 !== 3}))},
  play: async ({canvas, userEvent}) => {
    const time = (t: string) => canvas.getByRole('radio', {name: t});
    await userEvent.tab();
    await expect(time('09:30')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect(time('18:00')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(time('09:30')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(time('18:00')).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(time('09:30')).toHaveFocus();
    await expect(time('09:30')).toHaveAttribute('aria-checked', 'true');
  },
};
/** One free time: every arrow keeps focus there and selects it, never a taken one. */
export const OneFreeTime: Story = {
  args: {slots: slots.map((s, i) => ({...s, available: i === 5})), onSelect: fn()},
  render: (args) => <TimeSlotPicker {...args} />,
  play: async ({args, canvas, userEvent}) => {
    const free = canvas.getByRole('radio', {name: '13:00'});
    await userEvent.tab();
    for (const key of ['{ArrowRight}', '{ArrowLeft}', '{ArrowDown}', '{ArrowUp}', '{Home}', '{End}']) {
      await userEvent.keyboard(key);
      await expect(free).toHaveFocus();
    }
    await expect(new Set((args.onSelect as ReturnType<typeof fn>).mock.calls.flat())).toEqual(new Set([slots[5]!.start]));
  },
};

const at = (t: string) => '2030-01-15T' + t + ':00Z';
const calls = (f: unknown) => (f as ReturnType<typeof fn>).mock.calls;

function EveningFooter({part}: {part: 'morning' | 'afternoon' | 'evening'}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{alignItems: 'flex-start', gap: 4}}>
      <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>The {part} is full.</Text>
      <Button variant="text">Join the waiting list</Button>
    </View>
  );
}
/** `renderFooter` draws under a part of the day, inside the one radio group and after its times. */
export const Footer: Story = {
  args: {
    slots: [{start: at('09:00')}, {start: at('10:00')}, {start: at('19:00'), available: false}],
    renderFooter: (part) => (part === 'evening' ? <EveningFooter part={part} /> : null),
  },
  play: async ({canvas, userEvent}) => {
    await expect(canvas.getAllByRole('radiogroup')).toHaveLength(1);
    const radios = canvas.getAllByRole('radio');
    const action = canvas.getByRole('button', {name: 'Join the waiting list'});
    await expect(canvas.getByRole('radiogroup')).toContainElement(action);
    await expect(radios.at(-1)!.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(canvas.getByText('Nothing free').compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await expect(stopsIn(radios)).toHaveLength(1);
    await userEvent.tab();
    await expect(radios[0]).toHaveFocus();
    await userEvent.tab();
    await expect(action).toHaveFocus();
  },
};

const takenSlots = [{start: at('09:00')}, {start: at('10:00'), available: false}, {start: at('11:00')}, {start: at('19:00'), available: false}];
/** With `onPressTaken` a taken time is a button: reachable by the arrows, pressable, never chosen. A full part of the day shows its times. */
export const TakenPressable: Story = {
  args: {slots: takenSlots, selected: at('10:00'), onSelect: fn(), onPressTaken: fn()},
  play: async ({args, canvas, userEvent}) => {
    const taken = canvas.getByRole('button', {name: '10:00, taken, notify me'});
    const late = canvas.getByRole('button', {name: '19:00, taken, notify me'});
    await expect(taken).not.toHaveAttribute('aria-disabled');
    await expect(taken).not.toHaveAttribute('aria-checked');
    await expect(taken).not.toHaveAttribute('disabled');
    await expect(canvas.getByText('Nothing free')).toBeVisible();
    const items = [...canvas.getAllByRole('radio'), ...canvas.getAllByRole('button')];
    await expect(stopsIn(items)).toEqual([canvas.getByRole('radio', {name: '09:00'})]);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await expect(taken).toHaveFocus();
    await expect(args.onSelect).not.toHaveBeenCalled();
    await expect(args.onPressTaken).not.toHaveBeenCalled();
    await userEvent.keyboard('{Enter}');
    await expect(calls(args.onPressTaken)).toEqual([[at('10:00')]]);
    await userEvent.keyboard(' ');
    await expect(calls(args.onPressTaken)).toEqual([[at('10:00')], [at('10:00')]]);
    await userEvent.click(late);
    await expect(calls(args.onPressTaken).at(-1)).toEqual([at('19:00')]);
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};
/** Every time taken: still one tab stop, a named group and no radio group, since nothing can be chosen. */
export const AllTakenPressable: Story = {
  args: {slots: takenSlots.map((s) => ({...s, available: false})), onPressTaken: fn(), labels: {takenAction: 'tell me if it opens', taken: undefined}},
  play: async ({canvas, userEvent}) => {
    await expect(canvas.queryByRole('radiogroup')).toBeNull();
    await expect(canvas.getByRole('group', {name: 'Start time'})).toBeVisible();
    const buttons = canvas.getAllByRole('button');
    await expect(buttons).toHaveLength(4);
    await expect(stopsIn(buttons)).toEqual([buttons[0]]);
    await userEvent.tab();
    await expect(canvas.getByRole('button', {name: '09:00, taken, tell me if it opens'})).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(buttons[3]).toHaveFocus();
  },
};
/** A focused time that becomes taken (the server said no) keeps the focus. */
export const FocusKeptWhenTaken: Story = {
  args: {onPressTaken: fn()},
  argTypes: {slots: {control: false}},
  render: (args) => {
    const [gone, setGone] = React.useState<string>();
    return <TimeSlotPicker {...args} onSelect={setGone} slots={takenSlots.map((s) => (s.start === gone ? {...s, available: false} : s))} />;
  },
  play: async ({canvas, userEvent}) => {
    await userEvent.tab();
    await userEvent.keyboard(' ');
    await waitFor(() => expect(canvas.getByRole('button', {name: '09:00, taken, notify me'})).toHaveFocus());
  },
};

/* Where each time sits inside its picker. */
const boxes = (group: HTMLElement) => [...group.querySelectorAll('[role="radio"]')].map((r) => {
  const b = r.getBoundingClientRect(), g = group.getBoundingClientRect();
  return [b.left - g.left, b.top - g.top, b.width, b.height];
});
/** A pending time shows a pulsing bar and says so, without moving anything. Activating a pending time does nothing. */
export const Pending: Story = {
  args: {slots: slots.map((s, i) => ({...s, pending: i === 1 || i === 2})), selected: slots[2]!.start, onSelect: fn()},
  render: (args) => (
    <View style={{gap: 24}}>
      <TimeSlotPicker {...args} />
      <TimeSlotPicker {...args} slots={slots} labels={{group: 'Without pending'}} />
    </View>
  ),
  play: async ({args, canvas, userEvent}) => {
    const busy = canvas.getByRole('radio', {name: '10:00, pending'});
    await expect(busy).toHaveAttribute('aria-busy', 'true');
    await expect(canvas.getByRole('radio', {name: '09:30, pending'})).toHaveAttribute('aria-busy', 'true');
    await expect(busy.querySelector('[data-testid="pending"]')).not.toBeNull();
    const [a, b] = canvas.getAllByRole('radiogroup');
    await expect(boxes(a!)).toEqual(boxes(b!));
    await userEvent.click(busy);
    await expect(args.onSelect).not.toHaveBeenCalled();
    await userEvent.click(canvas.getByRole('radio', {name: '09:30, pending'}));
    await expect(args.onSelect).not.toHaveBeenCalled();
    /* Pressing does nothing, so it says it is disabled and shows no pressed layer; it stays focusable. */
    await expect(busy).toHaveAttribute('aria-disabled', 'true');
    await expect(busy).not.toHaveAttribute('disabled');
    await userEvent.pointer({keys: '[MouseLeft>]', target: busy});
    await new Promise((r) => setTimeout(r, 200));
    const layers = findStateLayers(busy).map((n) => Number(getComputedStyle(n).opacity));
    await userEvent.pointer({keys: '[/MouseLeft]', target: busy});
    await expect(Math.max(0, ...layers)).toBeLessThan(state.pressed);
    busy.focus();
    await expect(busy).toHaveFocus();
  },
};

/** `selectionMode="manual"`: arrows only move the focus; Space, Enter or a press chooses. */
export const Manual: Story = {
  args: {selectionMode: 'manual', onSelect: fn()},
  play: async ({args, canvas, userEvent}) => {
    await userEvent.tab();
    for (const key of ['{ArrowRight}', '{ArrowDown}', '{ArrowLeft}', '{ArrowUp}', '{End}', '{Home}', '{ArrowRight}']) await userEvent.keyboard(key);
    await expect(canvas.getByRole('radio', {name: '09:30'})).toHaveFocus();
    await expect(args.onSelect).not.toHaveBeenCalled();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{ArrowRight}{Enter}');
    await expect(calls(args.onSelect)).toEqual([[slots[1]!.start], [slots[2]!.start]]);
    await expect(canvas.getByRole('radio', {name: '10:00'})).toHaveAttribute('aria-checked', 'true');
  },
};

/** Text at 200%, as a device's font setting scales it: the time keeps clear space from the outline. At 100% the time is still 48dp. */
export const LargeTextClearance: Story = {
  play: async ({canvas}) => {
    const slot = canvas.getByRole('radio', {name: '09:00'});
    const text = canvas.getByText('09:00');
    await expect(slot.getBoundingClientRect().height).toBe(48);
    const cs = getComputedStyle(text);
    const [size, line] = [parseFloat(cs.fontSize), parseFloat(cs.lineHeight)];
    text.style.fontSize = `${size * 2}px`;
    text.style.lineHeight = `${line * 2}px`;
    const b = slot.getBoundingClientRect(), t = text.getBoundingClientRect();
    await expect(t.top - b.top).toBeGreaterThanOrEqual(8);
    await expect(b.bottom - t.bottom).toBeGreaterThanOrEqual(8);
  },
};

/* Lets a play test change the slots without clicking anything, which would move the focus by itself. */
let refresh: (gone: boolean) => void;
/** A time that leaves the list and comes back later does not pull the focus from wherever it went. */
export const FocusNotStolenByRefresh: Story = {
  args: {onPressTaken: fn()},
  argTypes: {slots: {control: false}},
  render: (args) => {
    const [gone, setGone] = React.useState(false);
    refresh = setGone;
    return (
      <View style={{gap: 16, alignItems: 'flex-start'}}>
        <TimeSlotPicker {...args} slots={gone ? takenSlots.slice(1) : takenSlots} />
        <Button variant="text">Elsewhere</Button>
      </View>
    );
  },
  play: async ({canvas, userEvent}) => {
    await userEvent.tab();
    await expect(canvas.getByRole('radio', {name: '09:00'})).toHaveFocus();
    refresh(true);
    await waitFor(() => expect(canvas.queryByRole('radio', {name: '09:00'})).toBeNull());
    const elsewhere = canvas.getByRole('button', {name: 'Elsewhere'});
    elsewhere.focus();
    refresh(false);
    await waitFor(() => expect(canvas.getByRole('radio', {name: '09:00'})).toBeVisible());
    await expect(elsewhere).toHaveFocus();
  },
};
/** The arrows do not ask again for the chosen time that is still pending. */
export const PendingOnlyFreeTime: Story = {
  args: {slots: [{start: at('09:00'), pending: true}, {start: at('10:00'), available: false}], selected: at('09:00'), onSelect: fn()},
  play: async ({args, canvas, userEvent}) => {
    await userEvent.tab();
    for (const key of ['{ArrowRight}', '{ArrowLeft}', '{Home}', '{End}', ' ', '{Enter}']) await userEvent.keyboard(key);
    await expect(canvas.getByRole('radio', {name: '09:00, pending'})).toHaveFocus();
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};
/** A pending time that is not chosen yet asks for nothing either, by press, key or arrow. */
export const PendingNotChosen: Story = {
  args: {slots: [{start: at('09:00')}, {start: at('10:00'), pending: true}], onSelect: fn()},
  play: async ({args, canvas, userEvent}) => {
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    const busy = canvas.getByRole('radio', {name: '10:00, pending'});
    await expect(busy).toHaveFocus();
    await userEvent.keyboard(' {Enter}');
    await userEvent.click(busy);
    await expect(args.onSelect).not.toHaveBeenCalled();
    await expect(busy).toHaveAttribute('aria-checked', 'false');
  },
};
/** A time held for this user may arrive as `available: false`: pending wins, so it is not taken and offers no taken action. */
export const PendingHeld: Story = {
  args: {slots: [{start: at('09:00'), available: false, pending: true}, {start: at('10:00')}], selected: at('09:00'), onSelect: fn(), onPressTaken: fn()},
  play: async ({args, canvas, userEvent}) => {
    const held = canvas.getByRole('radio', {name: '09:00, pending'});
    await expect(held).toHaveAttribute('aria-checked', 'true');
    await expect(held).toHaveAttribute('aria-disabled', 'true');
    await expect(canvas.queryByRole('button')).toBeNull();
    await expect(canvas.queryByText('Nothing free')).toBeNull();
    await expect(getComputedStyle(canvas.getByText('09:00')).textDecorationLine).toBe('none');
    await userEvent.tab();
    await expect(held).toHaveFocus();
    await userEvent.keyboard(' {Enter}');
    await userEvent.click(held);
    await expect(args.onPressTaken).not.toHaveBeenCalled();
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};

/* Lets a play test take a time without clicking anything, which would move the focus by itself. */
let takeTime: (start: string) => void;
/** A focused time that turns taken, with nothing to press on it, hands the tab stop on, and the arrows still leave it. */
export const FocusedTimeTaken: Story = {
  tags: ['!autodocs'],
  args: {onSelect: fn()},
  argTypes: {slots: {control: false}},
  render: (args) => {
    const [gone, setGone] = React.useState<string>();
    takeTime = setGone;
    return <TimeSlotPicker {...args} slots={['09:00', '10:00', '11:00'].map((t) => ({start: at(t), available: at(t) !== gone}))} />;
  },
  play: async ({args, canvas, userEvent}) => {
    const radios = canvas.getAllByRole('radio');
    radios[1]!.focus();
    takeTime(at('10:00'));
    await waitFor(() => expect(radios[1]).toHaveAttribute('aria-disabled', 'true'));
    await expect(stopsIn(radios)).toEqual([radios[0]]);
    await userEvent.keyboard(' {Enter}');
    await expect(args.onSelect).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}');
    await expect(radios[2]).toHaveFocus();
  },
};
