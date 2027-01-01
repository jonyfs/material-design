import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {Animated, ScrollView, Text, View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Button} from '../../components/buttons/Button';
import {Dialog} from '../../components/collections/Dialog';
import {TextField} from '../../components/forms/TextField';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {AppShell, useAppNav, type AppSection} from './AppShell';
import {useAppState} from './useAppState';
import {SectionTitle} from './ui';
import {AppFrame, appArgs, appArgTypes, appParameters} from './AppStory';
import type {Device, Route} from './core';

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

/** The tablet rail is a navigation landmark named after the app, as the phone bar is. */
export const RailIsNamed: Story = {
  args: {device: 'tablet'},
  play: async ({canvasElement}) => {
    await settleLayout();
    await expect(await within(canvasElement).findByRole('navigation', {name: 'Mail'})).toBeVisible();
  },
};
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

/**
 * Parks the push and pop transition at `at` (1 is its first frame, 0 its end) until `release()`: under Vitest it would
 * otherwise jump to the end.
 */
function holdTransition(at: number) {
  const animated = Animated as any;
  const original = animated.timing;
  const held: (() => void)[] = [];
  const durations: number[] = [];
  animated.timing = (value: any, config: any) => {
    durations.push(config.duration);
    return {
      start: (done?: (r: {finished: boolean}) => void) => {
        value.setValue(at);
        held.push(() => { value.setValue(config.toValue); done?.({finished: true}); });
      },
      stop: () => {},
      reset: () => {},
    };
  };
  return {durations, release: () => { for (const f of held.splice(0)) f(); }, restore: () => { animated.timing = original; }};
}

function MailList() {
  const nav = useAppNav();
  return (
    <ScrollView testID="mail-list" style={{flex: 1}}>
      {Array.from({length: 30}, (_, i) => (
        <Button key={i} variant="text" onPress={() => nav.push({screen: 'mail', title: `Mail ${i + 1}`, params: {n: i + 1}})}>{`Open mail ${i + 1}`}</Button>
      ))}
    </ScrollView>
  );
}
function MailDetail({route}: {route: {params?: Record<string, unknown>}}) {
  const nav = useAppNav();
  const [starred, setStarred] = React.useState(false);
  const n = route.params?.n as number;
  return (
    <View>
      <Screen label={`Mail ${n}`} />
      <Button variant="text" onPress={() => setStarred(true)}>{starred ? 'Starred' : 'Star'}</Button>
      <Button variant="text" onPress={() => nav.push({screen: 'mail', title: `Mail ${n + 1}`, params: {n: n + 1}})}>Next mail</Button>
    </View>
  );
}
const mailSections: AppSection[] = [{id: 'inbox', label: 'Inbox', icon: 'inbox', screen: MailList}, ...sections.slice(1)];
const mailRender = (args: {device: Device}) => (
  <AppFrame device={args.device}><AppShell name="Mail" sections={mailSections} screens={{mail: MailDetail}} /></AppFrame>
);
const fullMotion = () => {
  (globalThis as any).__mdReducedMotion = false;
  return () => { delete (globalThis as any).__mdReducedMotion; };
};

/** The screen a text belongs to: the nearest ancestor that the transition moves or fades. */
const layerOf = (el: HTMLElement) => {
  let n: HTMLElement | null = el;
  while (n && n.dataset.testid !== 'shell-layer') n = n.parentElement;
  return n!;
};
const look = (el: HTMLElement) => {
  const cs = getComputedStyle(el);
  return {x: cs.transform === 'none' ? 0 : new DOMMatrix(cs.transform).m41, opacity: Number(cs.opacity), inert: el.hasAttribute('inert'), shown: cs.display !== 'none'};
};
const listLayer = (root: HTMLElement) => layerOf(within(root).getByTestId('mail-list'));

/** `sign` is 1 left to right, -1 right to left; `travel` is 0 under reduced motion. */
const pushAndPop = (sign: number, travel = 30): Story['play'] => async ({canvasElement, step}) => {
  const c = within(canvasElement);
  await settleLayout();
  const invoker = await c.findByRole('button', {name: 'Open mail 2'});
  const list = listLayer(canvasElement);
  let hold = holdTransition(1);
  try {
    await step('push, first frame: the detail waits at the end side, the list has not moved and is inert', async () => {
      await userEvent.click(invoker);
      const detail = layerOf(c.getByText('Mail 2 screen'));
      await expect(hold.durations).toEqual([300, 300]);
      await expect(look(detail)).toEqual({x: travel * sign, opacity: 0, inert: false, shown: true});
      await expect({...look(list), x: Math.abs(look(list).x)}).toEqual({x: 0, opacity: 1, inert: true, shown: true});
      await expect(detail).toHaveFocus();
    });
    await step('the list cannot be reached with Tab, by a press or by assistive technology', async () => {
      for (let i = 0; i < 6; i++) {
        await userEvent.tab();
        await expect(list.contains(document.activeElement)).toBe(false);
      }
      const r = invoker.getBoundingClientRect();
      await expect(list.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))).toBe(false);
      await expect(c.queryByRole('button', {name: 'Open mail 2'})).toBeNull();
    });
    await step('at the end the detail is in place and the list is hidden', async () => {
      hold.release();
      await waitFor(() => expect(look(list).shown).toBe(false));
      await expect(look(layerOf(c.getByText('Mail 2 screen')))).toEqual({x: 0, opacity: 1, inert: false, shown: true});
    });
    hold.restore();
    hold = holdTransition(0.7);
    await step('pop, under way: mirrored, the list comes from the start side, and focus is back on the control that pushed', async () => {
      const detail = layerOf(c.getByText('Mail 2 screen'));
      await userEvent.click(c.getByRole('button', {name: 'Back'}));
      await expect(detail).toBeInTheDocument();
      await expect(look(detail)).toMatchObject({inert: true, opacity: 0});
      await expect(look(detail).x).toBeCloseTo(travel * 0.3 * sign, 1);
      await expect(look(list)).toMatchObject({inert: false, shown: true});
      await expect(look(list).x).toBeCloseTo(-travel * 0.7 * sign, 1);
      await expect(look(list).opacity, 'visible while most of its travel is ahead').toBeGreaterThan(0.4);
      await expect(look(list).opacity).toBeLessThan(1);
      await expect(invoker).toHaveFocus();
    });
    await step('at the end the detail is gone', async () => {
      hold.release();
      await waitFor(() => expect(c.queryByText('Mail 2 screen')).toBeNull());
      await expect(look(list)).toEqual({x: 0, opacity: 1, inert: false, shown: true});
    });
  } finally {
    hold.restore();
  }
};

/** Shared-axis X: a pushed detail comes from the end side and the list leaves to the start; back is the mirror. */
export const PushPopTransition: Story = {args: {device: 'phone'}, beforeEach: fullMotion, render: mailRender, play: pushAndPop(1)};
export const PushPopTransitionRtl: Story = {args: {device: 'phone'}, globals: {direction: 'rtl'}, beforeEach: fullMotion, render: mailRender, play: pushAndPop(-1)};
/** Reduced motion: the same crossfade, in place. */
export const PushPopTransitionReduced: Story = {args: {device: 'phone'}, globals: {motion: 'reduced'}, render: mailRender, play: pushAndPop(1, 0)};

/** Push, pop and push again before anything has finished: no screen of an earlier step stays, and the new detail starts fresh. */
export const FastPushPopPush: Story = {
  args: {device: 'phone'},
  render: mailRender,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    const open = (n: number) => within(listLayer(canvasElement)).getByText(`Open mail ${n}`).click();
    const hold = holdTransition(0.5);
    try {
      open(1);
      (await c.findByText('Star')).click();
      await c.findByText('Starred');
      c.getByRole('button', {name: 'Back'}).click();
      await waitFor(() => expect(c.queryByRole('button', {name: 'Back'})).toBeNull());
      open(2);
      await c.findByText('Mail 2 screen');
      await expect(c.queryByText('Mail 1 screen')).toBeNull();
      await expect(c.getByText('Star')).toBeInTheDocument();
      hold.release(); // the two abandoned transitions report their end too
      await waitFor(() => expect(look(listLayer(canvasElement)).shown).toBe(false));
      await expect(canvasElement.querySelectorAll('[data-testid="shell-layer"]')).toHaveLength(2);
      await expect(look(layerOf(c.getByText('Mail 2 screen')))).toEqual({x: 0, opacity: 1, inert: false, shown: true});
    } finally {
      hold.restore();
    }
  },
};

/** A detail over a detail, and back: focus lands on the detail that is shown, since the control that pushed is gone. */
export const DetailOverDetail: Story = {
  args: {device: 'phone'},
  render: mailRender,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await userEvent.click(await c.findByRole('button', {name: 'Open mail 1'}));
    await userEvent.click(c.getByRole('button', {name: 'Next mail'}));
    await waitFor(() => expect(c.queryByText('Mail 1 screen')).toBeNull());
    await userEvent.click(c.getByRole('button', {name: 'Back'}));
    await waitFor(() => expect(c.queryByText('Mail 2 screen')).toBeNull());
    await waitFor(() => expect(layerOf(c.getByText('Mail 1 screen'))).toHaveFocus());
  },
};

/** The list keeps its scroll position while a detail covers it and after it comes back. */
export const ScrollSurvivesDetail: Story = {
  args: {device: 'phone'},
  render: mailRender,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    const list = await c.findByTestId('mail-list');
    list.scrollTop = 400;
    await expect(list.scrollTop).toBe(400);
    const hold = holdTransition(0.5);
    try {
      within(list).getByText('Open mail 12').click();
      await c.findByText('Mail 12 screen');
      await expect(list.scrollTop, 'while it leaves').toBe(400);
      hold.release();
      await waitFor(() => expect(look(listLayer(canvasElement)).shown).toBe(false));
      c.getByRole('button', {name: 'Back'}).click();
      await waitFor(() => expect(look(listLayer(canvasElement)).shown).toBe(true));
      await expect(list.scrollTop, 'while it returns').toBe(400);
      hold.release();
      await waitFor(() => expect(c.queryByText('Mail 12 screen')).toBeNull());
      await expect(list.scrollTop).toBe(400);
    } finally {
      hold.restore();
    }
  },
};

/** Sections are peers: switching is instant, also in the middle of a push. */
export const SectionSwitchIsInstant: Story = {
  args: {device: 'phone'},
  render: mailRender,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    const hold = holdTransition(0.5);
    try {
      c.getByText('Open mail 1').click();
      await c.findByText('Mail 1 screen');
      const started = hold.durations.length;
      await userEvent.click(c.getByRole('button', {name: 'Sent'}));
      await expect(c.queryByText('Mail 1 screen')).toBeNull();
      await expect(look(layerOf(c.getByText('Sent screen')))).toEqual({x: 0, opacity: 1, inert: false, shown: true});
      await expect(hold.durations).toHaveLength(started);
    } finally {
      hold.restore();
    }
  },
};

/** Beside the list a detail opens in its pane at once: the list does not leave, so nothing slides. */
export const PaneHasNoTransition: Story = {
  args: {device: 'desktop'},
  render: mailRender,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    const hold = holdTransition(0.5);
    try {
      await userEvent.click(await c.findByRole('button', {name: 'Open mail 1'}));
      await c.findByRole('button', {name: 'Close detail'});
      await expect(hold.durations).toHaveLength(0);
      await expect(look(listLayer(canvasElement))).toEqual({x: 0, opacity: 1, inert: false, shown: true});
    } finally {
      hold.restore();
    }
  },
};

function TaskList() {
  const nav = useAppNav();
  const [tasks] = useAppState<{tasks: {id: number; name: string}[]}>();
  return <>{tasks.tasks.map((t) => <Button key={t.id} onPress={() => nav.push({screen: 'task', title: t.name, params: {id: t.id}})}>{`Open ${t.name}`}</Button>)}<Screen label="Tasks" /></>;
}
type Tasks = {tasks: {id: number; name: string}[]};
let leavingReads: (string | undefined)[] = [];
/** Reads its record without a guard, as a detail may: it used to be gone before the record was. */
function TaskDetail({route}: {route: {params?: Record<string, unknown>}}) {
  const nav = useAppNav();
  const [s, set] = useAppState<Tasks>();
  const task = s.tasks.find((t) => t.id === route.params?.id)!;
  leavingReads.push(task?.name);
  return (
    <>
      <Screen label={task.name} />
      <Button onPress={() => { set({tasks: s.tasks.filter((t) => t.id !== task.id)}); nav.back(); }}>Delete task</Button>
    </>
  );
}
/** Reads the store itself while it renders, so nothing keeps the record for it. */
function DirectTaskDetail({route}: {route: {params?: Record<string, unknown>}}) {
  const nav = useAppNav();
  const [, set, live] = useAppState<Tasks>();
  const task = live.getState().tasks.find((t) => t.id === route.params?.id)!;
  return (
    <>
      <Screen label={task.name} />
      <Button onPress={() => { set({tasks: []}); nav.back(); }}>Delete task</Button>
    </>
  );
}
const taskSections: AppSection[] = [{id: 'tasks', label: 'Tasks', icon: 'task', screen: TaskList}, ...sections.slice(1)];
const deleteTask = (check: (c: ReturnType<typeof within>) => Promise<void>): Story['play'] => async ({canvasElement}) => {
  const c = within(canvasElement);
  await settleLayout();
  await userEvent.click(await c.findByRole('button', {name: 'Open Water plants'}));
  leavingReads = [];
  const hold = holdTransition(0.9);
  try {
    await userEvent.click(c.getByRole('button', {name: 'Delete task'}));
    await expect(c.getByText('Tasks screen')).toBeVisible();
    await expect(c.queryByRole('button', {name: 'Open Water plants'})).toBeNull();
    await check(c);
    hold.release();
    await waitFor(() => expect(c.queryByText('Water plants screen')).toBeNull());
  } finally {
    hold.restore();
  }
};
const taskRender = (Detail: typeof TaskDetail) => (args: {device: Device}) => (
  <AppFrame device={args.device}>
    <AppShell name="Tasks" sections={taskSections} screens={{task: Detail}} initialState={{tasks: [{id: 1, name: 'Water plants'}]}} />
  </AppFrame>
);
/** A detail that deletes its own record and goes back keeps showing the record while it leaves; the list below is already without it. */
export const DeletedRecordWhileLeaving: Story = {
  args: {device: 'phone'},
  render: taskRender(TaskDetail),
  play: deleteTask(async (c) => {
    await expect(look(layerOf(c.getByText('Water plants screen')))).toMatchObject({inert: true});
    await expect(leavingReads).not.toContain(undefined);
  }),
};
/** A leaving detail that cannot render is dropped, and the app stands. */
export const LeavingErrorIsDropped: Story = {
  args: {device: 'phone'},
  render: taskRender(DirectTaskDetail),
  play: deleteTask(async (c) => { await expect(c.queryByText('Water plants screen')).toBeNull(); }),
};

/** Keyboard focus after Back, when a detail was pushed by the shell's own FAB or its opener is gone. */
function FocusList() {
  const nav = useAppNav();
  const [s] = useAppState<Tasks>();
  return <>{s.tasks.map((t) => <Button key={t.id} onPress={() => nav.push({screen: 'task', title: t.name, params: {id: t.id}})}>{`Open ${t.name}`}</Button>)}</>;
}
const focusSections: AppSection[] = [
  {id: 'tasks', label: 'Tasks', icon: 'task', screen: FocusList, fab: {icon: 'add', label: 'New task', onPress: (nav) => nav.push({screen: 'task', title: 'Water plants', params: {id: 1}})}},
  ...sections.slice(1),
];
const focusRender = (args: {device: Device}) => (
  <AppFrame device={args.device}>
    <AppShell name="Tasks" sections={focusSections} screens={{task: TaskDetail}} initialState={{tasks: [{id: 1, name: 'Water plants'}]}} />
  </AppFrame>
);
const backButton = {name: /^(Back|Close detail)$/};
const press = async (el: HTMLElement) => { el.focus(); await userEvent.keyboard('{Enter}'); };

const fabGetsFocusBack: Story['play'] = async ({canvasElement}) => {
  const c = within(canvasElement);
  await settleLayout();
  await press(await c.findByRole('button', {name: 'New task'}));
  await press(await c.findByRole('button', backButton));
  await waitFor(() => expect(c.queryByRole('button', backButton)).toBeNull());
  await waitFor(() => expect(c.getByRole('button', {name: 'New task'})).toHaveFocus());
};
/** Back from a detail that the FAB pushed: the FAB has focus again, in the bar, rail and drawer layouts. */
export const FabGetsFocusBackPhone: Story = {args: {device: 'phone'}, render: focusRender, play: fabGetsFocusBack};
export const FabGetsFocusBackTablet: Story = {args: {device: 'tablet'}, render: focusRender, play: fabGetsFocusBack};
export const FabGetsFocusBackDesktop: Story = {args: {device: 'desktop'}, render: focusRender, play: fabGetsFocusBack};

const headingTakesFocus = (leave: (c: ReturnType<typeof within>) => Promise<void>): Story['play'] => async ({canvasElement}) => {
  const c = within(canvasElement);
  await settleLayout();
  await press(await c.findByRole('button', {name: 'Open Water plants'}));
  await c.findByRole('button', backButton);
  await leave(c);
  await waitFor(() => expect(c.queryByRole('button', backButton)).toBeNull());
  const heading = c.getByRole('heading', {name: 'Tasks'});
  await waitFor(() => expect(heading).toHaveFocus());
  await expect(heading).toHaveAttribute('tabindex', '-1');
};
const deleteOpener = headingTakesFocus(async (c) => press(c.getByRole('button', {name: 'Delete task'})));
/** The record that opened the detail is deleted there: its button is gone, so the section's heading takes focus. */
export const DeletedOpenerFocusesHeading: Story = {args: {device: 'phone'}, render: focusRender, play: deleteOpener};
export const DeletedOpenerFocusesHeadingPane: Story = {args: {device: 'desktop'}, render: focusRender, play: deleteOpener};
/** The section is mounted again after a switch, so its button is a new one: Back gives focus to the section's heading. */
export const SectionSwitchThenBackFocusesHeading: Story = {
  args: {device: 'phone'},
  render: focusRender,
  play: headingTakesFocus(async (c) => {
    await press(c.getByRole('button', {name: 'Sent'}));
    await c.findByText('Sent screen');
    await press(c.getByRole('button', {name: 'Tasks'}));
    await press(await c.findByRole('button', backButton));
  }),
};

/** A detail with its own state, in a shell whose width changes while the detail is open, as when a tablet is turned. */
function DraftDetail() {
  const nav = useAppNav();
  const {colors, typescale} = useTheme();
  const [count, setCount] = React.useState(0);
  const [note, setNote] = React.useState('');
  return (
    <ScrollView testID="draft-scroll" style={{flex: 1}}>
      <TextField label="Note" value={note} onChangeText={setNote} />
      <Button onPress={() => setCount((n) => n + 1)}>Count</Button>
      <Button onPress={() => nav.push({screen: 'draft', title: 'Second draft'})}>Open second draft</Button>
      <Text style={[typescale.bodyLarge, {color: colors.onSurface, height: 2000}]}>{`Counted ${count}`}</Text>
    </ScrollView>
  );
}
const draftSections: AppSection[] = [{id: 'inbox', label: 'Inbox', icon: 'inbox', screen: DraftInbox}, ...sections.slice(1)];
function DraftInbox() {
  const nav = useAppNav();
  return <Button onPress={() => nav.push({screen: 'draft', title: 'Draft'})}>Open draft</Button>;
}
function TurningShell({from}: {from: number}) {
  const [width, setWidth] = React.useState(from);
  return (
    <View style={{height: 700, width: 1000}}>
      <Button variant="text" onPress={() => setWidth((w) => (w === 1000 ? 390 : 1000))}>Turn</Button>
      <View style={{flex: 1, width}}>
        <AppShell name="Drafts" sections={draftSections} screens={{draft: DraftDetail}} />
      </View>
    </View>
  );
}
const keepsState: Story['play'] = async ({canvasElement, step}) => {
  const c = within(canvasElement);
  await settleLayout();
  await press(await c.findByRole('button', {name: 'Open draft'}));
  await userEvent.click(await c.findByRole('button', {name: 'Count'}));
  const note = c.getByRole('textbox', {name: 'Note'});
  await userEvent.type(note, 'Call Ana');
  const scroller = c.getByTestId('draft-scroll');
  scroller.scrollTop = 40;
  const paneNow = () => !!c.queryByRole('button', {name: 'Close detail'});
  for (const turn of ['first', 'second']) {
    await step(`the ${turn} turn keeps the text, the count, the focus and the scroll position`, async () => {
      const pane = paneNow();
      c.getByText('Turn').click(); // no pointer events: focus stays in the field, as when a device is turned
      await waitFor(() => expect(paneNow()).toBe(!pane));
      await expect(c.getByRole('textbox', {name: 'Note'})).toBe(note);
      await expect(note).toHaveValue('Call Ana');
      await expect(note).toHaveFocus();
      await expect(c.getByText('Counted 1')).toBeVisible();
      await expect(scroller.scrollTop).toBe(40);
      await expect(canvasElement.querySelector('[inert]')).toBeNull(); // the change of layout is instant
    });
  }
  await step('Back still returns focus to the opener', async () => {
    await press(c.getByRole('button', backButton));
    await waitFor(() => expect(c.getByRole('button', {name: 'Open draft'})).toHaveFocus());
  });
};
/** Turned from the pushed layout to the pane and back: an open detail keeps what was typed, its focus and its scroll position. */
export const DetailKeepsStateFromPush: Story = {render: () => <TurningShell from={390} />, play: keepsState};
export const DetailKeepsStateFromPane: Story = {render: () => <TurningShell from={1000} />, play: keepsState};

/** Focus that is on the detail as a whole moves to what stands for it in the other layout, not to the page. */
export const DetailKeepsFocusOnTurn: Story = {
  render: () => <TurningShell from={1000} />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await press(await c.findByRole('button', {name: 'Open draft'}));
    await waitFor(() => expect(c.getByRole('heading', {name: 'Draft'})).toHaveFocus());
    c.getByText('Turn').click();
    await waitFor(() => expect(c.getByRole('region', {name: 'Draft'})).toHaveFocus());
    c.getByText('Turn').click();
    await waitFor(() => expect(c.getByRole('heading', {name: 'Draft'})).toHaveFocus());
  },
};

/** A second record opened over the first starts with its own state, in the pane and on a phone after a turn. */
export const NextDetailStartsFresh: Story = {
  render: () => <TurningShell from={1000} />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await press(await c.findByRole('button', {name: 'Open draft'}));
    await userEvent.type(await c.findByRole('textbox', {name: 'Note'}), 'Call Ana');
    await press(c.getByRole('button', {name: 'Open second draft'}));
    await waitFor(() => expect(c.getByRole('heading', {name: 'Second draft'})).toHaveFocus());
    await expect(c.getByRole('textbox', {name: 'Note'})).toHaveValue('');
    c.getByText('Turn').click();
    await waitFor(() => expect(c.getByRole('region', {name: 'Second draft'})).toBeVisible());
    await expect(c.getByRole('textbox', {name: 'Note'})).toHaveValue('');
  },
};

const translated = {
  back: 'Go back',
  closeDetail: 'Dismiss detail',
  badge: (section: string, hasCount: boolean) => (hasCount ? `unread in ${section}` : `news in ${section}`),
};
const badgedSections: AppSection[] = [{...mailSections[0], badge: 3}, {...sections[1], badge: true}, sections[2]];
const labelled = (back: string): Story['play'] => async ({canvasElement}) => {
  const c = within(canvasElement);
  await settleLayout();
  await expect(await c.findByRole('button', {name: /unread in Inbox/})).toBeVisible();
  await expect(c.getByRole('button', {name: /news in Sent/})).toBeVisible();
  await userEvent.click(c.getByRole('button', {name: 'Open mail 1'}));
  await expect(await c.findByRole('button', {name: back})).toBeVisible();
};
const labelledRender = (args: {device: Device}) => (
  <AppFrame device={args.device}><AppShell name="Mail" sections={badgedSections} screens={{mail: MailDetail}} labels={translated} /></AppFrame>
);
/** `labels` replaces the built-in names of the back button, the pane's close button and the badges. */
export const OwnLabelsPhone: Story = {args: {device: 'phone'}, render: labelledRender, play: labelled('Go back')};
export const OwnLabelsPane: Story = {args: {device: 'desktop'}, render: labelledRender, play: labelled('Dismiss detail')};

const mail = (n: number): Route => ({screen: 'mail', title: `Mail ${n}`, params: {n}});
const sectionSpy = fn();
const routeSpy = fn();
const resetSpies = () => { sectionSpy.mockClear(); routeSpy.mockClear(); };

/** An app that owns the place, as one that keeps it in the URL: the outer buttons stand for a link and the browser. */
function ControlledShell({reject = false}: {reject?: boolean}) {
  const [section, setSection] = React.useState('inbox');
  const [route, setRoute] = React.useState<Route | null>(mail(3));
  return (
    <View style={{height: 700, width: 390}}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap'}}>
        <Button variant="text" onPress={() => { setSection('sent'); setRoute(null); }}>Link to sent</Button>
        <Button variant="text" onPress={() => { setSection('inbox'); setRoute(mail(1)); }}>Link to mail 1</Button>
        <Button variant="text" onPress={() => setRoute(mail(2))}>Link to mail 2</Button>
        <Button variant="text" onPress={() => setRoute(null)}>Link to the list</Button>
      </View>
      <View style={{flex: 1}}>
        <AppShell name="Mail" sections={mailSections} screens={{mail: MailDetail}}
          section={section} onSectionChange={(id) => { sectionSpy(id); if (!reject) setSection(id); }}
          route={route} onRouteChange={(r, id) => { routeSpy(r, id); if (!reject) setRoute(r); }} />
      </View>
    </View>
  );
}

/** `section` and `route` show what the app says, and the callbacks report only what the person does in the shell. */
export const Controlled: Story = {
  parameters: {controls: {disable: true}},
  beforeEach: resetSpies,
  render: () => <ControlledShell />,
  play: async ({canvasElement, step}) => {
    const c = within(canvasElement);
    await settleLayout();
    const press1 = async (name: string) => userEvent.click(await c.findByRole('button', {name}));
    const shows = (text: string) => waitFor(() => expect(c.getByText(text)).toBeVisible());
    const gone = (text: string) => waitFor(() => expect(c.queryByText(text)).toBeNull());
    await step('a deep link opens on its detail, and prop changes report nothing', async () => {
      await shows('Mail 3 screen');
      await press1('Link to mail 2');
      await shows('Mail 2 screen');
      await press1('Link to the list');
      await gone('Mail 2 screen');
      await press1('Link to sent');
      await shows('Sent screen');
      await press1('Link to mail 1');
      await shows('Mail 1 screen');
      await expect(sectionSpy).not.toHaveBeenCalled();
      await expect(routeSpy).not.toHaveBeenCalled();
    });
    await step('push and back report the new route', async () => {
      await press1('Next mail');
      await shows('Mail 2 screen');
      await expect(routeSpy).toHaveBeenLastCalledWith(mail(2), 'inbox');
      await press1('Back');
      await shows('Mail 1 screen');
      await expect(routeSpy).toHaveBeenLastCalledWith(mail(1), 'inbox');
      await press1('Back');
      await gone('Mail 1 screen');
      await expect(routeSpy).toHaveBeenLastCalledWith(null, 'inbox');
      await expect(routeSpy).toHaveBeenCalledTimes(3);
    });
    await step('a press on a destination reports the section, and a re-tap the reset route', async () => {
      await press1('Sent');
      await shows('Sent screen');
      await expect(sectionSpy).toHaveBeenCalledTimes(1);
      await expect(sectionSpy).toHaveBeenLastCalledWith('sent');
      await press1('Inbox');
      await press1('Open mail 2');
      await shows('Mail 2 screen');
      routeSpy.mockClear();
      await press1('Inbox');
      await gone('Mail 2 screen');
      await expect(routeSpy).toHaveBeenCalledTimes(1);
      await expect(routeSpy).toHaveBeenLastCalledWith(null, 'inbox');
    });
  },
};

/** An app that does not take a change keeps the shell where its props put it. */
export const ControlledRejects: Story = {
  parameters: {controls: {disable: true}},
  beforeEach: resetSpies,
  render: () => <ControlledShell reject />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await userEvent.click(await c.findByRole('button', {name: 'Back'}));
    await expect(routeSpy).toHaveBeenLastCalledWith(null, 'inbox');
    await userEvent.click(c.getByRole('button', {name: 'Sent'}));
    await expect(sectionSpy).toHaveBeenLastCalledWith('sent');
    await expect(c.getByText('Mail 3 screen')).toBeVisible();
    await expect(c.queryByText('Sent screen')).toBeNull();
  },
};

/** Without `section` and `route` the shell keeps the place; the defaults set where it starts and the callbacks still report. */
export const UncontrolledDefaults: Story = {
  args: {device: 'phone'},
  beforeEach: resetSpies,
  render: (args) => (
    <AppFrame device={args.device}>
      <AppShell name="Mail" sections={mailSections} screens={{mail: MailDetail}} defaultSection="inbox" defaultRoute={mail(4)}
        onSectionChange={sectionSpy} onRouteChange={routeSpy} />
    </AppFrame>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await expect(await c.findByText('Mail 4 screen')).toBeVisible();
    await expect(routeSpy).not.toHaveBeenCalled();
    await userEvent.click(c.getByRole('button', {name: 'Back'}));
    await expect(routeSpy).toHaveBeenLastCalledWith(null, 'inbox');
    await userEvent.click(c.getByRole('button', {name: 'Sent'}));
    await expect(await c.findByText('Sent screen')).toBeVisible();
    await expect(sectionSpy).toHaveBeenLastCalledWith('sent');
  },
};

const oneSection: Story['play'] = async ({canvasElement}) => {
  const c = within(canvasElement);
  await settleLayout();
  await expect(await c.findByRole('button', {name: 'Compose'})).toBeVisible();
  await expect(c.getByText('Inbox screen')).toBeVisible();
  await expect(c.queryByRole('navigation')).toBeNull();
  await expect(c.queryByRole('button', {name: 'Inbox'})).toBeNull();
};
const oneRender = (args: {device: Device}) => (
  <AppFrame device={args.device}><AppShell name="Mail" sections={sections.slice(0, 1)} /></AppFrame>
);
/** One section (a role that may open only one): the top bar, the screen and its action, with no navigation. */
export const OneSection: Story = {args: {device: 'phone'}, render: oneRender, play: oneSection};
export const OneSectionDesktop: Story = {args: {device: 'desktop'}, render: oneRender, play: oneSection};

/** `level` places a `SectionTitle` in the page's heading outline; without it the web heading stays level 1. */
export const SectionTitleLevels: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <View style={{padding: 16}}>
      <SectionTitle>Overview</SectionTitle>
      <SectionTitle level={2}>Activity</SectionTitle>
      <SectionTitle level={3}>This week</SectionTitle>
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(c.getByRole('heading', {level: 1, name: 'Overview'})).toBeVisible();
    await expect(c.getByRole('heading', {level: 2, name: 'Activity'})).toBeVisible();
    await expect(c.getByRole('heading', {level: 3, name: 'This week'})).toBeVisible();
  },
};

/** Both values come from one string, as from a URL; each handler writes the whole of it. */
function UrlShell({initial = 'inbox/3'}: {initial?: string}) {
  const [url, setUrl] = React.useState(initial);
  const [section, n] = url.split('/');
  return (
    <View style={{height: 700, width: 390}}>
      <AppShell name="Mail" sections={jumpSections} screens={{mail: MailDetail}}
        section={section!} onSectionChange={(id) => { sectionSpy(id); setUrl(id); }}
        route={n ? mail(Number(n)) : null}
        onRouteChange={(r, id) => { routeSpy(r, id); setUrl(r ? `${id}/${r.params!.n}` : id); }} />
    </View>
  );
}
/** A screen that moves twice in one press. */
function JumpScreen() {
  const nav = useAppNav();
  return (
    <View style={{alignItems: 'flex-start'}}>
      <Button onPress={() => { nav.select('inbox'); nav.push(mail(3)); }}>Jump to mail 3</Button>
      <Button onPress={() => nav.push(mail(3))}>Jump to mail 3 here</Button>
    </View>
  );
}
const jumpSections: AppSection[] = [mailSections[0]!, {...sections[1]!, screen: JumpScreen}];

/** `onRouteChange` names the section of the route, so an app can write both from either callback. */
export const ControlledFromOneUrl: Story = {
  parameters: {controls: {disable: true}},
  beforeEach: resetSpies,
  render: () => <UrlShell />,
  play: async ({canvasElement, step}) => {
    const c = within(canvasElement);
    await settleLayout();
    await step('a section press over an open detail ends on that section', async () => {
      await userEvent.click(await c.findByRole('button', {name: 'Sent'}));
      await expect(await c.findByRole('button', {name: 'Jump to mail 3'})).toBeVisible();
      await expect(sectionSpy).toHaveBeenLastCalledWith('sent');
      await expect(routeSpy).toHaveBeenLastCalledWith(null, 'sent');
    });
    await step('select then push in one press starts the push from the selected section', async () => {
      sectionSpy.mockClear();
      routeSpy.mockClear();
      await userEvent.click(c.getByRole('button', {name: 'Jump to mail 3'}));
      await waitFor(() => expect(c.getByText('Mail 3 screen')).toBeVisible());
      await expect(sectionSpy).toHaveBeenLastCalledWith('inbox');
      await expect(routeSpy).toHaveBeenLastCalledWith(mail(3), 'inbox');
    });
  },
};

/** A detail that moves in several ways, in an app that keeps the route. */
function OpsDetail({route}: {route: Route}) {
  const nav = useAppNav();
  return (
    <View style={{alignItems: 'flex-start'}}>
      <Screen label={route.title ?? ''} />
      <Button variant="text" onPress={() => nav.push(mail(1))}>Push 1</Button>
      <Button variant="text" onPress={() => nav.push(mail(2))}>Push 2</Button>
      <Button variant="text" onPress={() => nav.replace(mail(1))}>Replace with 1</Button>
      <Button variant="text" onPress={() => { nav.push(mail(2)); nav.replace(mail(3)); }}>Push 2 and replace with 3</Button>
      <Button variant="text" onPress={() => { nav.push(mail(2)); nav.push(mail(3)); }}>Push 2 and 3</Button>
      <Button variant="text" onPress={() => nav.push({screen: 'mail', title: 'Mail 1 quoted', params: {n: 1}})}>Push 1 quoted</Button>
    </View>
  );
}
function OpsShell() {
  const [route, setRoute] = React.useState<Route | null>(mail(1));
  const [locked, setLocked] = React.useState(false);
  return (
    <View style={{height: 700, width: 390}}>
      <View style={{flexDirection: 'row'}}>
        <Button variant="text" onPress={() => setLocked((v) => !v)}>Lock</Button>
        <Button variant="text" onPress={() => setRoute(mail(2))}>Outside link to mail 2</Button>
        <Button variant="text" onPress={() => setRoute(mail(3))}>Outside link to mail 3</Button>
      </View>
      <View style={{flex: 1}}>
        <AppShell name="Mail" sections={mailSections} screens={{mail: OpsDetail}} route={route}
          onRouteChange={(r) => { routeSpy(r); if (!locked) setRoute(r); }} />
      </View>
    </View>
  );
}
const opsPlay = (run: (press: (name: string) => Promise<void>, shows: (title: string) => Promise<unknown>, root: () => Promise<unknown>, c: ReturnType<typeof within>) => Promise<void>): Story => ({
  parameters: {controls: {disable: true}},
  beforeEach: resetSpies,
  render: () => <OpsShell />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    const press = async (name: string) => userEvent.click(await c.findByRole('button', {name}));
    const shows = (title: string) => waitFor(() => expect(c.getByText(`${title} screen`)).toBeVisible());
    const root = () => waitFor(() => expect(c.queryByRole('button', {name: 'Push 1'})).toBeNull());
    await run(press, shows, root, c);
  },
});

/** A move the app refused leaves nothing behind: the next Back goes back. */
export const ControlledRefusedPush = opsPlay(async (press, shows, root) => {
  await press('Push 2');
  await shows('Mail 2');
  await press('Lock');
  await press('Push 1');
  await press('Lock');
  await press('Back');
  await shows('Mail 1');
  await press('Back');
  await root();
});

/** Back works over two entries with the same route. */
export const ControlledBackOverSameRoute = opsPlay(async (press, shows, root) => {
  await press('Push 2');
  await press('Replace with 1');
  await shows('Mail 1');
  await press('Back');
  await press('Back');
  await root();
});

/** Back works between two routes that differ by title only. */
export const ControlledBackOverTitle = opsPlay(async (press, shows, root) => {
  await press('Push 1 quoted');
  await shows('Mail 1 quoted');
  await press('Back');
  await shows('Mail 1');
  await press('Back');
  await root();
});

/** Two moves in one press keep the whole back stack. */
export const ControlledPushThenReplace = opsPlay(async (press, shows, root) => {
  await press('Push 2 and replace with 3');
  await shows('Mail 3');
  await press('Back');
  await shows('Mail 1');
  await press('Back');
  await root();
});
export const ControlledTwoPushes = opsPlay(async (press, shows, root) => {
  await press('Push 2 and 3');
  await shows('Mail 3');
  await press('Back');
  await shows('Mail 2');
});

/** A change the app makes from outside the shell leaves focus where the person has it. */
export const ControlledKeepsOutsideFocus = opsPlay(async (press, shows, _root, c) => {
  await press('Outside link to mail 2');
  await shows('Mail 2');
  await expect(c.getByRole('button', {name: 'Outside link to mail 2'})).toHaveFocus();
});

/** Two sections with an equal detail: the press still reports the route of the section it goes to. */
export const ControlledEqualRoutes: Story = {
  parameters: {controls: {disable: true}},
  beforeEach: resetSpies,
  render: () => <UrlShell initial="inbox/3" />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await userEvent.click(await c.findByRole('button', {name: 'Sent'}));
    await userEvent.click(await c.findByRole('button', {name: 'Jump to mail 3 here'}));
    await userEvent.click(await c.findByRole('button', {name: 'Inbox'}));
    await userEvent.click(await c.findByRole('button', {name: 'Next mail'}));
    await userEvent.click(await c.findByRole('button', {name: 'Back'}));
    await waitFor(() => expect(c.getByText('Mail 3 screen')).toBeVisible());
    routeSpy.mockClear();
    await userEvent.click(c.getByRole('button', {name: 'Sent'}));
    await expect(routeSpy).toHaveBeenLastCalledWith(mail(3), 'sent');
    await expect(await c.findByText('Mail 3 screen')).toBeVisible();
  },
};

/** A route from a stale URL that only matches an object's built-in names shows the section. */
export const InheritedScreenName: Story = {
  args: {device: 'phone'},
  render: (args) => (
    <AppFrame device={args.device}>
      <AppShell name="Mail" sections={mailSections} screens={{mail: MailDetail}} defaultRoute={{screen: 'constructor'}} />
    </AppFrame>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(await c.findByRole('button', {name: 'Open mail 1'})).toBeVisible();
  },
};

/** With no navigation bar, the shell itself stays clear of the home indicator. */
export const OneSectionSafeArea: Story = {
  args: {device: 'phone'}, render: oneRender,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    const root = await c.findByLabelText('Mail');
    const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]) as CSSStyleRule[];
    const declared = [root.getAttribute('style') ?? '', ...rules.filter((r) => r.selectorText && root.matches(r.selectorText)).map((r) => r.cssText)].join(' ');
    await expect(declared).toContain('safe-area-inset-bottom');
  },
};

/** A refused move leaves nothing that moves focus later: the next change is the app's own. */
export const ControlledRefusedKeepsOutsideFocus = opsPlay(async (press, shows, _root, c) => {
  await press('Lock');
  await press('Push 2');
  await press('Lock');
  await press('Outside link to mail 3');
  await shows('Mail 3');
  await expect(c.getByRole('button', {name: 'Outside link to mail 3'})).toHaveFocus();
});

/** After a refused push, Back from a screen the app opened does not go to the button of the refused one. */
function RefusedOpenerShell() {
  const [route, setRoute] = React.useState<Route | null>(null);
  return (
    <View style={{height: 700, width: 390}}>
      <Button variant="text" onPress={() => setRoute(mail(2))}>Outside link to mail 2</Button>
      <View style={{flex: 1}}>
        <AppShell name="Mail" sections={mailSections} screens={{mail: MailDetail}} route={route}
          onRouteChange={(r) => { if (!r) setRoute(null); }} />
      </View>
    </View>
  );
}
export const ControlledRefusedOpener: Story = {
  parameters: {controls: {disable: true}},
  render: () => <RefusedOpenerShell />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await userEvent.click(await c.findByRole('button', {name: 'Open mail 5'}));
    await userEvent.click(c.getByRole('button', {name: 'Outside link to mail 2'}));
    await waitFor(() => expect(c.getByText('Mail 2 screen')).toBeVisible());
    await userEvent.click(c.getByRole('button', {name: 'Back'}));
    await waitFor(() => expect(c.queryByText('Mail 2 screen')).toBeNull());
    await expect(c.getByRole('button', {name: 'Open mail 5'})).not.toHaveFocus();
  },
};

/** An app that rebuilds the route without its title still gets focus back on the button that pushed. */
function UntitledShell() {
  const [route, setRoute] = React.useState<Route | null>(null);
  return (
    <View style={{height: 700, width: 390}}>
      <AppShell name="Mail" sections={mailSections} screens={{mail: MailDetail}} route={route}
        onRouteChange={(r) => setRoute(r ? {screen: r.screen, params: r.params!} : null)} />
    </View>
  );
}
export const ControlledOwnTitle: Story = {
  parameters: {controls: {disable: true}},
  render: () => <UntitledShell />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await userEvent.click(await c.findByRole('button', {name: 'Open mail 5'}));
    await waitFor(() => expect(c.getByText('Mail 5 screen')).toBeVisible());
    await userEvent.click(c.getByRole('button', {name: 'Back'}));
    await waitFor(() => expect(c.getByRole('button', {name: 'Open mail 5'})).toHaveFocus());
  },
};

/** An accepted move is over: the app going back to it later, from outside the shell, leaves focus where it is. */
export const ControlledKeepsOutsideFocusAfterAccept: Story = {
  parameters: {controls: {disable: true}},
  beforeEach: resetSpies,
  render: () => <ControlledShell />,
  play: async ({canvas: c}) => {
    await settleLayout();
    const press = async (name: string) => userEvent.click(await c.findByRole('button', {name}));
    const shows = (text: string) => waitFor(() => expect(c.getByText(text)).toBeVisible());
    const gone = (text: string) => waitFor(() => expect(c.queryByText(text)).toBeNull());
    await press('Link to the list');
    await gone('Mail 3 screen');
    await press('Open mail 1');
    await shows('Mail 1 screen');
    await press('Link to the list');
    await gone('Mail 1 screen');
    await press('Link to mail 1');
    await shows('Mail 1 screen');
    await expect(c.getByRole('button', {name: 'Link to mail 1'})).toHaveFocus();
  },
};

/** A move the app refused and then moved past is over too: its route shown later does not take focus. */
export const ControlledKeepsOutsideFocusAfterSupersede: Story = {
  parameters: {controls: {disable: true}},
  beforeEach: resetSpies,
  render: () => <ControlledShell reject />,
  play: async ({canvas: c}) => {
    await settleLayout();
    const press = async (name: string) => userEvent.click(await c.findByRole('button', {name}));
    const shows = (text: string) => waitFor(() => expect(c.getByText(text)).toBeVisible());
    const gone = (text: string) => waitFor(() => expect(c.queryByText(text)).toBeNull());
    await press('Link to the list');
    await gone('Mail 3 screen');
    await press('Open mail 2');
    await expect(routeSpy).toHaveBeenLastCalledWith(mail(2), 'inbox');
    await press('Link to mail 1');
    await shows('Mail 1 screen');
    await press('Link to the list');
    await gone('Mail 1 screen');
    await press('Link to mail 2');
    await shows('Mail 2 screen');
    await expect(c.getByRole('button', {name: 'Link to mail 2'})).toHaveFocus();
  },
};

/** Going to another section moves past a refused move too. */
export const ControlledKeepsOutsideFocusAfterSectionSupersede: Story = {
  parameters: {controls: {disable: true}},
  beforeEach: resetSpies,
  render: () => <ControlledShell reject />,
  play: async ({canvas: c}) => {
    await settleLayout();
    const press = async (name: string) => userEvent.click(await c.findByRole('button', {name}));
    const shows = (text: string) => waitFor(() => expect(c.getByText(text)).toBeVisible());
    const gone = (text: string) => waitFor(() => expect(c.queryByText(text)).toBeNull());
    await press('Link to the list');
    await gone('Mail 3 screen');
    await press('Open mail 2');
    await expect(routeSpy).toHaveBeenLastCalledWith(mail(2), 'inbox');
    await press('Link to sent');
    await shows('Sent screen');
    await press('Link to mail 2');
    await shows('Mail 2 screen');
    await expect(c.getByRole('button', {name: 'Link to mail 2'})).toHaveFocus();
  },
};

/** A section that opens a detail as soon as it mounts, as a list that selects its first row. */
function AutoOpen() {
  const nav = useAppNav();
  React.useEffect(() => { nav.push(mail(7)); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <Screen label="Sent" />;
}
const autoSections: AppSection[] = [mailSections[0], {...sections[1], screen: AutoOpen}];

/** A push made while the shell is mounting a section is still the shell's move: Back returns to what opened it. */
export const PushOnMountKeepsOpener: Story = {
  parameters: {controls: {disable: true}},
  render: () => <AppFrame device="tablet"><AppShell name="Mail" sections={autoSections} screens={{mail: MailDetail}} /></AppFrame>,
  play: async ({canvas}) => {
    await settleLayout();
    await userEvent.click(await canvas.findByRole('button', {name: 'Sent'}));
    await expect(await canvas.findByText('Mail 7 screen')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', {name: 'Back'}));
    await waitFor(() => expect(canvas.queryByText('Mail 7 screen')).toBeNull());
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Sent'})).toHaveFocus());
  },
};

const navHandle: {current: ReturnType<typeof useAppNav> | null} = {current: null};
function HandleList() {
  navHandle.current = useAppNav();
  return <Screen label="Inbox" />;
}
const handleSections: AppSection[] = [{...mailSections[0], screen: HandleList}, ...sections.slice(1)];

/** An app that takes the section of a move at once and its route a tick later. */
function SplitShell() {
  const [section, setSection] = React.useState('inbox');
  const [route, setRoute] = React.useState<Route | null>(null);
  return (
    <View style={{height: 700, width: 390}}>
      <Button variant="text" onPress={() => { navHandle.current!.select('sent'); navHandle.current!.push(mail(7)); }}>Open sent mail</Button>
      <View style={{flex: 1}}>
        <AppShell name="Mail" sections={handleSections} screens={{mail: MailDetail}} section={section} onSectionChange={setSection}
          route={route} onRouteChange={(r) => { setTimeout(() => setRoute(r), 50); }} />
      </View>
    </View>
  );
}

/** The section arriving first is not the answer: the move is still the shell's when its route follows, and takes focus. */
export const ControlledMoveAnsweredInTwoSteps: Story = {
  parameters: {controls: {disable: true}},
  render: () => <SplitShell />,
  play: async ({canvas}) => {
    await settleLayout();
    const open = await canvas.findByRole('button', {name: 'Open sent mail'});
    await userEvent.click(open);
    await expect(await canvas.findByText('Mail 7 screen')).toBeVisible();
    await waitFor(() => expect(open).not.toHaveFocus());
  },
};

function HandleMail({route}: {route: {params?: Record<string, unknown>}}) {
  navHandle.current = useAppNav();
  return <MailDetail route={route} />;
}
const fabSections: AppSection[] = [
  handleSections[0]!,
  {...sections[1]!, fab: {icon: 'edit', label: 'Write', onPress: (nav) => nav.push(mail(3))}},
];

/** An app with outer controls. It takes a section at once, and each route reported to it in a commit of its own, 50ms
 * after the one before is on screen: separate timers fire together on a busy machine, and React then draws only the last.
 * A section root comes with its section. `clears` shows the root of a new section until its route follows; `refuse`
 * takes nothing the shell reports, and `deaf` none of its details.
 * `own` leaves the section to the shell and controls the route alone. */
function LaggingShell({start = null, refuse = false, clears = false, deaf = false, own = false, outer}: {start?: Route | null; refuse?: boolean; clears?: boolean; deaf?: boolean; own?: boolean; outer: (set: {section: (id: string) => void; route: (r: Route | null) => void}) => Record<string, () => void>}) {
  const [section, setSection] = React.useState('inbox');
  const [route, setRoute] = React.useState<Route | null>(start);
  const [queue, setQueue] = React.useState<(Route | null)[]>([]);
  const moved = React.useRef(false);
  React.useEffect(() => {
    if (!queue.length) return undefined;
    const timer = setTimeout(() => { setRoute(queue[0]!); setQueue((q) => q.slice(1)); }, 50);
    return () => clearTimeout(timer);
  }, [queue]);
  return (
    <View style={{height: 700, width: 768}}>
      <View style={{flexDirection: 'row', flexWrap: 'wrap'}}>
        {Object.entries(outer({section: setSection, route: setRoute})).map(([name, press]) => <Button key={name} variant="text" onPress={press}>{name}</Button>)}
      </View>
      <View style={{flex: 1}}>
        <AppShell name="Mail" width={768} sections={fabSections} screens={{mail: HandleMail}} {...(own ? {} : {section})} route={route}
          onSectionChange={(id) => { if (refuse) return; moved.current = true; setSection(id); if (clears) setRoute(null); }}
          onRouteChange={(r) => {
            if (refuse || (deaf && r)) return;
            const together = moved.current && !r;
            moved.current = false;
            if (together) setRoute(r); else setQueue((q) => [...q, r]);
          }} />
      </View>
    </View>
  );
}

const rememberSentDetail = async (canvas: Parameters<NonNullable<Story['play']>>[0]['canvas']) => {
  await settleLayout();
  await userEvent.click(await canvas.findByRole('button', {name: 'Sent'}));
  await userEvent.click(await canvas.findByRole('button', {name: 'Write'}));
  await expect(await canvas.findByText('Mail 3 screen')).toBeVisible();
  await userEvent.click(canvas.getByRole('button', {name: 'Inbox'}));
  await waitFor(() => expect(canvas.queryByText('Mail 3 screen')).toBeNull());
};

/** A section that arrives before its remembered detail shows its root for a tick: the opener of the detail is kept. */
export const ControlledSectionBeforeDetailKeepsOpener: Story = {
  parameters: {controls: {disable: true}},
  render: () => <LaggingShell outer={() => ({})} />,
  play: async ({canvas}) => {
    await rememberSentDetail(canvas);
    await userEvent.click(canvas.getByRole('button', {name: 'Sent'}));
    await expect(await canvas.findByText('Mail 3 screen')).toBeVisible();
    await userEvent.click(canvas.getByRole('button', {name: 'Back'}));
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Write'})).toHaveFocus());
  },
};

/** The same move asked from outside the shell is still the shell's: its detail takes focus. */
export const ControlledSectionBeforeDetailTakesFocus: Story = {
  parameters: {controls: {disable: true}},
  render: () => <LaggingShell outer={() => ({'Show sent': () => navHandle.current!.select('sent')})} />,
  play: async ({canvas}) => {
    await rememberSentDetail(canvas);
    // Inbox is shown: its screen renders the handle.
    const show = canvas.getByRole('button', {name: 'Show sent'});
    await userEvent.click(show);
    await expect(await canvas.findByText('Mail 3 screen')).toBeVisible();
    await waitFor(() => expect(show).not.toHaveFocus());
  },
};

/** Two moves in one press, taken one at a time: the step between is part of the answer. */
export const ControlledTwoMovesTakenInTurn: Story = {
  parameters: {controls: {disable: true}},
  render: () => <LaggingShell start={mail(3)} outer={() => ({'Swap mail': () => { navHandle.current!.back(); navHandle.current!.push(mail(7)); }})} />,
  play: async ({canvas}) => {
    await settleLayout();
    await expect(await canvas.findByText('Mail 3 screen')).toBeVisible();
    const swap = canvas.getByRole('button', {name: 'Swap mail'});
    await userEvent.click(swap);
    await expect(await canvas.findByText('Mail 7 screen')).toBeVisible();
    await waitFor(() => expect(swap).not.toHaveFocus());
  },
};

/** A refused move to another section is over once the app moves on where it is: that place set later takes no focus. */
export const ControlledKeepsOutsideFocusAfterRefusedSectionMove: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <LaggingShell refuse outer={({section, route}) => ({
      'Ask sent mail': () => { navHandle.current!.select('sent'); navHandle.current!.push(mail(7)); },
      'Link to inbox mail': () => route(mail(1)),
      'Link to sent': () => { section('sent'); route(null); },
      'Link to mail 7': () => route(mail(7)),
    })} />
  ),
  play: async ({canvas}) => {
    await settleLayout();
    const press = async (name: string) => userEvent.click(await canvas.findByRole('button', {name}));
    await press('Ask sent mail');
    await press('Link to inbox mail');
    await expect(await canvas.findByText('Mail 1 screen')).toBeVisible();
    await press('Link to sent');
    await expect(await canvas.findByText('Sent screen')).toBeVisible();
    await press('Link to mail 7');
    await expect(await canvas.findByText('Mail 7 screen')).toBeVisible();
    await expect(canvas.getByRole('button', {name: 'Link to mail 7'})).toHaveFocus();
  },
};

/**
 * A new section shown at its root (`route` null) before the route asked for arrives has not answered the move either:
 * the detail remembered there comes back with what was under it, and Back returns to what opened it.
 */
export const ControlledNullBeforeDetailKeepsOpener: Story = {
  parameters: {controls: {disable: true}},
  render: () => <LaggingShell clears outer={() => ({
    'Push mail 4': () => navHandle.current!.push(mail(4)),
    'Open inbox mail': () => navHandle.current!.push(mail(1)),
  })} />,
  play: async ({canvas}) => {
    await settleLayout();
    const press = async (name: string) => userEvent.click(await canvas.findByRole('button', {name}));
    const shows = (text: string) => waitFor(() => expect(canvas.getByText(text)).toBeVisible());
    await press('Sent');
    await press('Write');
    await shows('Mail 3 screen');
    await press('Push mail 4');
    await shows('Mail 4 screen');
    await press('Inbox');
    // A detail open in the section being left: `null` is then no route the move passed through.
    await press('Open inbox mail');
    await shows('Mail 1 screen');
    await press('Sent');
    await shows('Mail 4 screen');
    await press('Back');
    await shows('Mail 3 screen');
    await press('Back');
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Write'})).toHaveFocus());
  },
};

/** The same with the section left to the shell and only the route controlled: the remembered stack stays two deep. */
export const ControlledRouteOnlyKeepsStack: Story = {
  parameters: {controls: {disable: true}},
  render: () => <LaggingShell clears own outer={() => ({
    'Push mail 4': () => navHandle.current!.push(mail(4)),
    'Open inbox mail': () => navHandle.current!.push(mail(1)),
  })} />,
  play: ControlledNullBeforeDetailKeepsOpener.play!,
};

/** The same move asked from outside the shell: the detail that arrives after the root takes focus. */
export const ControlledNullBeforeDetailTakesFocus: Story = {
  parameters: {controls: {disable: true}},
  render: () => <LaggingShell clears outer={() => ({
    'Open inbox mail': () => navHandle.current!.push(mail(1)),
    'Show sent': () => navHandle.current!.select('sent'),
  })} />,
  play: async ({canvas}) => {
    await rememberSentDetail(canvas);
    await userEvent.click(canvas.getByRole('button', {name: 'Open inbox mail'}));
    await waitFor(() => expect(canvas.getByText('Mail 1 screen')).toBeVisible());
    const show = canvas.getByRole('button', {name: 'Show sent'});
    await userEvent.click(show);
    await waitFor(() => expect(canvas.getByText('Mail 3 screen')).toBeVisible());
    await waitFor(() => expect(show).not.toHaveFocus());
  },
};

/**
 * A section shown at its root and then left ends the move: the app going back there later is its own, so it takes no
 * focus and brings back none of the stack asked for.
 */
export const ControlledRootThenLeftForgetsMove: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <LaggingShell clears deaf outer={({section, route}) => ({
      'Link to sent mail 3': () => { section('sent'); route(mail(3)); },
      'Link to mail 4': () => route(mail(4)),
      'Link to inbox mail': () => { section('inbox'); route(mail(1)); },
      'Link to sent mail 4': () => { section('sent'); route(mail(4)); },
    })} />
  ),
  play: async ({canvas}) => {
    await settleLayout();
    const press = async (name: string) => userEvent.click(await canvas.findByRole('button', {name}));
    const shows = (text: string) => waitFor(() => expect(canvas.getByText(text)).toBeVisible());
    await press('Link to sent mail 3');
    await shows('Mail 3 screen');
    await press('Link to mail 4');
    await shows('Mail 4 screen');
    await press('Link to inbox mail');
    await shows('Mail 1 screen');
    await press('Sent');
    await shows('Sent screen');
    await press('Link to inbox mail');
    await shows('Mail 1 screen');
    await press('Link to sent mail 4');
    await shows('Mail 4 screen');
    await expect(canvas.getByRole('button', {name: 'Link to sent mail 4'})).toHaveFocus();
    await press('Back');
    await shows('Sent screen');
  },
};

/** The same when the app sets the section first and the detail after: a move left behind takes no focus. */
export const ControlledRootThenLeftKeepsOutsideFocus: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <LaggingShell clears deaf outer={({section, route}) => ({
      'Link to sent mail 4': () => { section('sent'); route(mail(4)); },
      'Link to inbox mail': () => { section('inbox'); route(mail(1)); },
      'Link to sent': () => { section('sent'); route(null); },
      'Link to mail 4': () => route(mail(4)),
    })} />
  ),
  play: async ({canvas}) => {
    await settleLayout();
    const press = async (name: string) => userEvent.click(await canvas.findByRole('button', {name}));
    const shows = (text: string) => waitFor(() => expect(canvas.getByText(text)).toBeVisible());
    await press('Link to sent mail 4');
    await shows('Mail 4 screen');
    await press('Link to inbox mail');
    await shows('Mail 1 screen');
    await press('Sent');
    await shows('Sent screen');
    await press('Link to inbox mail');
    await shows('Mail 1 screen');
    await press('Link to sent');
    await shows('Sent screen');
    await press('Link to mail 4');
    await shows('Mail 4 screen');
    await expect(canvas.getByRole('button', {name: 'Link to mail 4'})).toHaveFocus();
  },
};

/** An app that takes the route of a move at once and its section a tick later. */
function RouteFirstShell() {
  const [section, setSection] = React.useState('inbox');
  const [route, setRoute] = React.useState<Route | null>(null);
  return (
    <View style={{height: 700, width: 390}}>
      <Button variant="text" onPress={() => { navHandle.current!.select('sent'); navHandle.current!.push(mail(7)); }}>Open sent mail</Button>
      <View style={{flex: 1}}>
        <AppShell name="Mail" sections={handleSections} screens={{mail: MailDetail}} section={section} route={route}
          onSectionChange={(id) => { setTimeout(() => setSection(id), 50); }} onRouteChange={setRoute} />
      </View>
    </View>
  );
}

/** The route arriving before its section is the shell's move too: its detail takes focus. */
export const ControlledRouteBeforeSectionTakesFocus: Story = {
  parameters: {controls: {disable: true}},
  render: () => <RouteFirstShell />,
  play: async ({canvas}) => {
    await settleLayout();
    const open = await canvas.findByRole('button', {name: 'Open sent mail'});
    await userEvent.click(open);
    // Past the tick the section takes.
    await new Promise((resolve) => setTimeout(resolve, 200));
    await expect(canvas.getByText('Mail 7 screen')).toBeVisible();
    await expect(open).not.toHaveFocus();
  },
};

/** The screen a replace shows takes the focus its removed button held, pushed or in the pane. */
function ReplaceFrom() {
  const nav = useAppNav();
  return <Button variant="text" onPress={() => nav.replace({screen: 'to', title: 'Replaced'})}>Replace</Button>;
}
function ReplaceTo() {
  return <Screen label="Replaced" />;
}
function ReplaceHome() {
  const nav = useAppNav();
  return <Button variant="text" onPress={() => nav.push({screen: 'from', title: 'First'})}>Open first</Button>;
}
const replaceFocus = (width: number): Story => ({
  parameters: {controls: {disable: true}},
  render: () => (
    <View style={{height: 700, width}}>
      <AppShell name="Mail" width={width} sections={[{id: 'home', label: 'Home', icon: 'home', screen: ReplaceHome}, {id: 'b', label: 'Other', icon: 'star', screen: ReplaceTo}]} screens={{from: ReplaceFrom, to: ReplaceTo}} />
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await settleLayout();
    await userEvent.click(await c.findByRole('button', {name: 'Open first'}));
    (await c.findByRole('button', {name: 'Replace'})).focus();
    await userEvent.keyboard('{Enter}');
    await c.findByText('Replaced screen');
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
    await expect(document.activeElement!.closest('[data-testid="shell-layer"]') ?? document.activeElement).toHaveTextContent(/Replaced/);
  },
});
export const ReplaceMovesFocus = replaceFocus(390);
export const ReplaceMovesFocusPane = replaceFocus(1200);
