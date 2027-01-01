import React from 'react';
import {View} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Animated} from 'react-native';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {holdSprings} from '../../testing/holdSprings';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {motion} from '../../theme/tokens.js';
import {toRNSpring} from '../../theme/spring.js';
import {countAnimated, wait} from '../../testing/motionProbe';
import {SwipeableRow} from './SwipeableRow';
import {ThemedText} from './StoryText';

const row = (
  <View style={{padding: 16}}>
    <ThemedText>Swipe this row to reveal actions</ThemedText>
  </View>
);

const meta = {
  title: 'Collections/SwipeableRow',
  tags: ['autodocs'],
  component: SwipeableRow,
  args: {
    children: row,
    showMore: false,
    actions: [{key: 'archive', label: 'Archive', icon: 'archive'}],
  },
  argTypes: {showMore: {control: 'boolean'}, rtl: {control: 'boolean'}},
} satisfies Meta<typeof SwipeableRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Destructive: Story = {
  args: {actions: [{key: 'archive', label: 'Archive', icon: 'archive'}, {key: 'delete', label: 'Delete', icon: 'delete', destructive: true}]},
};
export const WithMore: Story = {args: {showMore: true}};
export const StatefulActions: Story = {
  render: (args) => {
    const [log, setLog] = React.useState('No action yet');
    return (
      <View style={{gap: 12}}>
        <SwipeableRow
          {...args}
          actions={[
            {key: 'pin', label: 'Pin', icon: 'push_pin', onPress: () => setLog('Pinned')},
            {key: 'delete', label: 'Delete', icon: 'delete', destructive: true, onPress: () => setLog('Deleted')},
          ]}
        />
        <ThemedText>{log}</ThemedText>
      </View>
    );
  },
};
export const LongLabels: Story = {
  args: {actions: [{key: 'done', label: 'Mark as done', icon: 'check'}, {key: 'delete', label: 'Delete forever', icon: 'delete', destructive: true}]},
};
/** Right-to-left: drag toward the right to reveal the actions, which sit on the left. `rtl` mirrors the swipe; `dir="rtl"` on the wrapper mirrors the layout. */
export const RightToLeft: Story = {
  args: {rtl: true, actions: [{key: 'archive', label: 'Archive', icon: 'archive'}, {key: 'delete', label: 'Delete', icon: 'delete', destructive: true}]},
  decorators: [(Story) => <View {...({dir: 'rtl'} as object)}><Story /></View>],
};

let spy: ReturnType<typeof countAnimated>;
const spyAnimated = () => { spy = countAnimated(Animated, ['spring']); return spy.restore; };
const rowLeft = (c: ReturnType<typeof within>) => c.getByText('Swipe this row to reveal actions').getBoundingClientRect().left;

/* The Motion toolbar global forces the shared `useReducedMotion` on: the row is at its end offset right after the gesture, with no spring frame in between. */
export const ReducedMotion: Story = {
  args: {showMore: true},
  globals: {motion: 'reduced'},
  beforeEach: spyAnimated,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const before = rowLeft(c);
    (await c.findByRole('button', {name: 'More actions'})).click();
    await wait(50);
    const now = rowLeft(c);
    await expect(before - now).toBe(72);
    await wait(250);
    await expect(rowLeft(c)).toBe(now);
    await expect(spy.calls.spring).toBe(0);
  },
};

/* Control: under full motion the same gesture goes through a spring. */
export const SpringsUnderFullMotion: Story = {
  args: {showMore: true},
  globals: {motion: 'full'},
  beforeEach: spyAnimated,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    (await c.findByRole('button', {name: 'More actions'})).click();
    await expect(spy.calls.spring).toBeGreaterThan(0);
  },
};

/** The accessible name of the overflow button can be replaced. */
export const MoreLabelOverride: Story = {
  args: {showMore: true, moreLabel: 'Row options'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Row options'})).toBeTruthy();
  },
};

/**
 * A mouse drag through `dxs` (offsets from the start); `release` lifts it. The events carry their own clock, 16ms a
 * step, so the release speed does not depend on how busy the machine is.
 */
let clock = 1000;
function drag(target: HTMLElement, dxs: number[]) {
  const r = target.getBoundingClientRect();
  const x0 = r.left + r.width / 2, clientY = r.top + r.height / 2;
  const fire = (type: string, dx: number) => {
    const event = new MouseEvent(type, {bubbles: true, cancelable: true, button: 0, buttons: type === 'mouseup' ? 0 : 1, clientX: x0 + dx, clientY});
    clock += 16;
    Object.defineProperty(event, 'timeStamp', {value: clock});
    target.dispatchEvent(event);
  };
  fire('mousedown', 0);
  for (const dx of dxs) fire('mousemove', dx);
  return {release: () => fire('mouseup', dxs[dxs.length - 1]!)};
}
/* Two flicks of 30dp, short of half the 72dp reveal: distance alone would send the row back both times. */
const flickOpenAndShut = (sign: 1 | -1) => async ({canvasElement}: {canvasElement: HTMLElement}) => {
  const c = within(canvasElement);
  const text = await c.findByText('Swipe this row to reveal actions');
  const rest = rowLeft(c);
  const probe = holdSprings(Animated, 1);
  try {
    drag(text, [10, 20, 30].map((d) => d * sign)).release();
    await waitFor(() => expect(rowLeft(c) - rest).toBe(72 * sign));
    const opening = probe.configs[0]!;
    await expect(opening).toMatchObject({toValue: 72 * sign, ...toRNSpring(motion.spring.standardDefaultSpatial)});
    await expect(opening.velocity * sign).toBeCloseTo(625); // 10px in 16ms, as px per second
    drag(text, [10, 20, 30].map((d) => d * -sign)).release();
    await waitFor(() => expect(rowLeft(c)).toBe(rest));
    await expect(probe.configs[1]!.velocity * sign).toBeCloseTo(-625);
  } finally {
    probe.restore();
  }
};
/** A short flick opens the row and a short flick back closes it. The spring starts at the finger's speed. */
export const FlickOpensAndCloses: Story = {globals: {motion: 'full'}, play: flickOpenAndShut(-1)};
export const FlickRightToLeft: Story = {
  args: {rtl: true},
  decorators: [(Story) => <View {...({dir: 'rtl'} as object)}><Story /></View>],
  globals: {motion: 'full'},
  play: flickOpenAndShut(1),
};

/** Dragged past the actions the row stretches a little instead of stopping dead, then settles open. */
export const StretchesPastTheActions: Story = {
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const text = await c.findByText('Swipe this row to reveal actions');
    const rest = rowLeft(c);
    const {release} = drag(text, [-40, -80, -120, -160]);
    await waitFor(() => expect(rest - rowLeft(c)).toBeGreaterThan(73));
    await expect(rest - rowLeft(c)).toBeLessThan(72 + 48);
    release();
    await waitFor(() => expect(rest - rowLeft(c)).toBe(72));
  },
};

/** A row caught while it settles is dragged from where it is, not from where it was heading. */
export const CaughtMidSpring: Story = {
  globals: {motion: 'full'},
  play: async ({canvas}) => {
    const text = await canvas.findByText('Swipe this row to reveal actions');
    const left = () => text.getBoundingClientRect().left;
    const rest = left();
    const probe = holdSprings(Animated, 0.5);
    try {
      /* Flicked open (the claim is at 10px, so the row follows 20) and held half way to -72. */
      drag(text, [-10, -20, -30]).release();
      await waitFor(() => expect(rest - left()).toBeCloseTo(46));
      const {release} = drag(text, [10, 20]); // 10px back after the claim
      await waitFor(() => expect(rest - left()).toBeCloseTo(36));
      probe.at(1);
      release();
    } finally {
      probe.restore();
    }
  },
};

/** Reduced motion: a flick still decides, and the row is at its end with no spring. */
export const FlickUnderReducedMotion: Story = {
  globals: {motion: 'reduced'},
  beforeEach: spyAnimated,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const text = await c.findByText('Swipe this row to reveal actions');
    const rest = rowLeft(c);
    drag(text, [-10, -20, -30]).release();
    await waitFor(() => expect(rest - rowLeft(c)).toBe(72));
    await expect(spy.calls.spring).toBe(0);
  },
};

/** Web: each revealed action shows hover, keyboard focus with the ring, and pressed, in its own content colour (light and dark). */
export const ActionStateLayers: Story = {
  args: {showMore: true, actions: [{key: 'archive', label: 'Archive', icon: 'archive'}, {key: 'delete', label: 'Delete', icon: 'delete', destructive: true}]},
  globals: {motion: 'reduced'},
  decorators: [withToneProbes],
  play: async ({canvasElement, userEvent: user}) => {
    const c = within(canvasElement);
    for (const [name, role] of [['Archive', 'onSecondaryContainer'], ['Delete', 'onError']] as const) {
      /* Pressing an action closes the row, so it is opened again for the next one. */
      (await c.findByRole('button', {name: 'More actions'})).click();
      const action = await c.findByRole('button', {name});
      await waitFor(() => expect(action).toHaveAttribute('tabindex', '0'));
      await user.hover(action);
      await waitFor(() => expect(findStateLayers(action)).toHaveLength(1));
      await expect(getComputedStyle(findStateLayers(action)[0]!).backgroundColor).toBe(toneOf(canvasElement, role));
      await user.unhover(action);
      /* The press closes the row and moves focus to More. */
      await expectStateLayers(action, {radius: 0, focusAfterClick: false});
    }
  },
};
export const ActionStateLayersDark: Story = {...ActionStateLayers, globals: {motion: 'reduced', mode: 'dark'}};

/** Running an action from the keyboard closes the row, so focus goes to the More button, not to the hidden action. */
export const FocusReturnsToMore: Story = {
  args: {showMore: true},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const more = await c.findByRole('button', {name: 'More actions'});
    more.focus();
    await userEvent.keyboard('{Enter}');
    const action = await c.findByRole('button', {name: 'Archive'});
    await waitFor(() => expect(action).toHaveAttribute('tabindex', '0'));
    action.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(action).toHaveAttribute('tabindex', '-1'));
    await expect(more).toHaveFocus();
  },
};

/** An action that moves focus itself (to a dialog, a field) keeps it there. */
export const ActionKeepsItsOwnFocus: Story = {
  tags: ['!autodocs'],
  args: {showMore: true},
  argTypes: {actions: {control: false}},
  render: (args) => {
    const target = React.useRef<HTMLButtonElement>(null);
    return (
      <View style={{gap: 16}}>
        <SwipeableRow {...args} actions={[{key: 'edit', label: 'Edit', icon: 'edit', onPress: () => target.current?.focus()}]} />
        <button type="button" ref={target}>Name field</button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    (await c.findByRole('button', {name: 'More actions'})).click();
    const action = await c.findByRole('button', {name: 'Edit'});
    await waitFor(() => expect(action).toHaveAttribute('tabindex', '0'));
    action.focus();
    await userEvent.keyboard('{Enter}');
    await expect(c.getByText('Name field')).toHaveFocus();
  },
};

/** A key still held after it opened the row, or ran an action, presses nothing else until it is let go. */
export const HeldEnterRunsNothing: Story = {
  tags: ['!autodocs'],
  args: {showMore: true},
  argTypes: {actions: {control: false}},
  render: (args) => {
    const [deleted, setDeleted] = React.useState(0);
    const [other, setOther] = React.useState(0);
    const next = React.useRef<HTMLButtonElement>(null);
    return (
      <View style={{gap: 16}}>
        <SwipeableRow {...args} actions={[{key: 'delete', label: 'Delete', icon: 'delete', destructive: true, onPress: () => { setDeleted((n) => n + 1); next.current?.focus(); }}]} />
        <button type="button" ref={next} onClick={() => setOther((n) => n + 1)}>Next control</button>
        <ThemedText>{`Deleted ${deleted}, next ${other}`}</ThemedText>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const user = userEvent.setup();
    const more = await c.findByRole('button', {name: 'More actions'});
    more.focus();
    await user.keyboard('{Enter>8/}');
    const action = c.getByRole('button', {name: 'Delete'});
    await expect(c.getByText('Deleted 0, next 0')).toBeInTheDocument();
    await waitFor(() => expect(action).toHaveFocus());
    /* A new press runs the action once, and holding it does not reach the control the action focused. */
    await user.keyboard('{Enter>8/}');
    await expect(c.getByText('Deleted 1, next 0')).toBeInTheDocument();
    await expect(c.getByText('Next control')).toHaveFocus();
    /* Once let go, the keyboard works again. */
    await user.keyboard('{Enter}');
    await expect(c.getByText('Deleted 1, next 1')).toBeInTheDocument();
  },
};

const heldKeyRow = (play: NonNullable<Story['play']>): Story => ({
  tags: ['!autodocs'],
  args: {showMore: true},
  argTypes: {actions: {control: false}},
  render: (args) => {
    const [deleted, setDeleted] = React.useState(0);
    return (
      <View style={{gap: 16}}>
        <SwipeableRow {...args} actions={[{key: 'delete', label: 'Delete', icon: 'delete', destructive: true, onPress: () => setDeleted((n) => n + 1)}]} />
        <textarea aria-label="Notes" />
        <ThemedText>{`Deleted ${deleted}`}</ThemedText>
      </View>
    );
  },
  play,
});

/** A mouse activation holds no key, so the next held Enter or Space still repeats. */
export const PointerLeavesKeyRepeatAlone: Story = heldKeyRow(async ({canvas}) => {
  const user = userEvent.setup();
  const notes = canvas.getByRole('textbox', {name: 'Notes'}) as HTMLTextAreaElement;
  await user.click(canvas.getByRole('button', {name: 'More actions'}));
  await user.click(notes);
  await user.keyboard('{Enter>5/}');
  await expect(notes.value).toBe('\n'.repeat(5));
  await user.click(canvas.getByRole('button', {name: 'Delete'}));
  await user.click(notes);
  await user.clear(notes);
  await user.keyboard('[Space>5/]');
  await expect(notes.value).toBe(' '.repeat(5));
});

/** Releasing another key, such as Shift, does not end the guard while Enter is still down. */
export const OtherKeyUpKeepsHeldEnterGuarded: Story = heldKeyRow(async ({canvas}) => {
  const user = userEvent.setup();
  canvas.getByRole('button', {name: 'More actions'}).focus();
  await user.keyboard('{Enter>}');
  await waitFor(() => expect(canvas.getByRole('button', {name: 'Delete'})).toHaveFocus());
  await user.keyboard('{Shift}');
  /* user-event marks no repeat across two calls, so the held key's repeat is sent by hand: false means swallowed. */
  const outside = canvas.getByRole('textbox', {name: 'Notes'});
  const repeats = () => outside.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', repeat: true, bubbles: true, cancelable: true}));
  await expect(repeats()).toBe(false);
  await user.keyboard('{/Enter}');
  await expect(repeats()).toBe(true);
  await expect(canvas.getByText('Deleted 0')).toBeInTheDocument();
});

/** Enter already held when focus arrives on the row: its repeats neither open the row nor run an action. */
export const EnterHeldBeforeFocusRunsNothing: Story = heldKeyRow(async ({canvas}) => {
  const user = userEvent.setup();
  const notes = canvas.getByRole('textbox', {name: 'Notes'});
  const more = canvas.getByRole('button', {name: 'More actions'});
  const moveOn = (e: Event) => { e.preventDefault(); more.focus(); };
  notes.addEventListener('keydown', moveOn, {once: true});
  notes.focus();
  await user.keyboard('{Enter>8/}');
  await expect(more).toHaveFocus();
  await expect(canvas.getByRole('button', {name: 'Delete', hidden: true})).toHaveAttribute('tabindex', '-1');
  await expect(canvas.getByText('Deleted 0')).toBeInTheDocument();
});

/* Short rows: the keyboard ring is inset there, so it must be whole (inside the row) and clear of the icon and the label. */
const shortRow = (height: number): Story => ({
  args: {
    showMore: false,
    children: <View style={{height, justifyContent: 'center', paddingHorizontal: 16}}><ThemedText>Short row</ThemedText></View>,
    actions: [{key: 'done', label: 'Mark as done', icon: 'check'}, {key: 'delete', label: 'Delete forever', icon: 'delete', destructive: true}],
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const name of ['Mark as done', 'Delete forever']) {
      const action = await c.findByRole('button', {name, hidden: true});
      action.tabIndex = 0;
      await userEvent.keyboard('{Shift}');
      action.focus();
      await waitFor(() => expect(action.querySelector('[data-focus-ring="inset"]')).not.toBeNull());
      await waitFor(() => {
        const ring = action.querySelector('[data-focus-ring]')!.getBoundingClientRect();
        const root = action.parentElement!.parentElement!.getBoundingClientRect();
        expect(ring.top).toBeGreaterThanOrEqual(root.top - 0.5);
        expect(ring.bottom).toBeLessThanOrEqual(root.bottom + 0.5);
        /* The ring is 3dp of border inside that box. */
        for (const part of [within(action).getByText(name), within(action).getByText(name).previousElementSibling!]) {
          const r = part.getBoundingClientRect();
          expect(r.top).toBeGreaterThanOrEqual(ring.top + 2.5);
          expect(r.bottom).toBeLessThanOrEqual(ring.bottom - 2.5);
        }
      });
      action.blur();
    }
  },
});
export const ShortRowFocusRing: Story = shortRow(40);
export const TwoLineRowFocusRing: Story = shortRow(52);

/* From 56dp two label lines fit the row, so neither is ellipsized. The row clips, and may take 1dp of each end. */
export const TwoLineLabels: Story = {
  args: {
    ...shortRow(56).args,
    actions: [{key: 'spam', label: 'Mark as spam', icon: 'report'}, {key: 'delete', label: 'Delete forever', icon: 'delete', destructive: true}],
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await c.findByRole('button', {name: 'Mark as spam', hidden: true});
    await wait(300); // the row draws two lines until it is measured
    for (const name of ['Mark as spam', 'Delete forever']) {
      const action = c.getByRole('button', {name, hidden: true});
      const label = within(action).getByText(name);
      const root = action.parentElement!.parentElement!.getBoundingClientRect();
      await expect(root.height).toBe(56);
      await expect(label.clientHeight).toBe(32);
      await expect(label.scrollHeight).toBeLessThanOrEqual(label.clientHeight);
      await expect(label.getBoundingClientRect().bottom).toBeLessThanOrEqual(root.bottom + 1);
      await expect(label.previousElementSibling!.getBoundingClientRect().top).toBeGreaterThanOrEqual(root.top - 1);
    }
  },
};
