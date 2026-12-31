import React from 'react';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Animated, Text, Pressable, View} from '../../rn';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {Menu, type MenuOption} from './Menu';
import {Button} from '../buttons/Button';
import {Dialog} from '../collections/Dialog';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {expectExitIsInert} from '../../testing/expectExitIsInert';
import {holdExit} from '../../testing/holdExit';
import {expectIconSize} from '../../testing/expectIconSize';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {InDialog, expectBackClosesInnerFirst, expectEscapeGestureCloses} from '../../testing/menuInDialog';
import {toneOf, withToneProbes} from '../../testing/ToneProbes';
import {expectTextInside} from '../../testing/expectTextInside';
import {narrow, narrowRtl} from './storyFrames';

const options: MenuOption[] = [
  {key: 'edit', label: 'Edit', icon: <Icon name="edit" size={20} />, trailing: '⌘E'},
  {key: 'copy', label: 'Copy', icon: <Icon name="content_copy" size={20} />, trailing: '⌘C'},
  /* The divider draws after its item, so it sits on the item before Delete to set Delete apart. */
  {key: 'share', label: 'Share', icon: <Icon name="share" size={20} />, disabled: true, divider: true},
  {key: 'delete', label: 'Delete', icon: <Icon name="delete" size={20} />},
];

const meta = {
  title: 'Navigation/Menu',
  tags: ['autodocs'],
  component: Menu,
  args: {open: true, options, accessibilityLabel: 'Actions'},
  argTypes: {open: {control: 'boolean'}, accessibilityLabel: {control: 'text'}},
} satisfies Meta<typeof Menu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Plain: Story = {args: {options: options.map(({icon, trailing, ...o}) => o)}};
export const WithDisabledItem: Story = {args: {options: options.slice(0, 3)}};
export const Closed: Story = {args: {open: false}};

/** Selecting an item reports its key. */
export const Interactive: Story = {
  render: (args) => {
    const [last, setLast] = React.useState<string>('none');
    const {colors, typescale} = useTheme();
    return (
      <>
        <Menu {...args} onSelect={(k) => setLast(k)} />
        <Text accessibilityLiveRegion="polite" style={[typescale.bodyMedium, {marginTop: 16, color: colors.onSurface}]}>
          Last selected: {last}
        </Text>
      </>
    );
  },
};

const longOptions: MenuOption[] = [
  {key: 'move', label: 'Move to another workspace and keep the sharing settings', icon: <Icon name="drive_file_move" size={20} />, trailing: '⌘⇧M'},
  {key: 'copy', label: 'Copy link', icon: <Icon name="link" size={20} />, trailing: '⌘L'},
];
/** A long label with a shortcut at 320dp: the label wraps, the shortcut keeps its width, and the row grows instead of clipping. */
export const LongLabelNarrow: Story = {args: {options: longOptions}, decorators: [narrow], play: ({canvasElement}) => expectTextInside(canvasElement, '[role="menuitem"]')};
export const LongLabelNarrowRtl: Story = {args: {options: longOptions}, decorators: [narrowRtl], play: ({canvasElement}) => expectTextInside(canvasElement, '[role="menuitem"]')};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="menuitem"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="menuitem"]')[0]);
  },
};

/** Web: Tab leaves the menu and Shift+Tab comes back to its active item (the first enabled one), not to the item the
 *  arrows last reached: the roving hook forgets the last focused item once focus leaves the group (#206, #262). */
export const TabReturnsToActiveItem: Story = {
  render: (args) => (
    <>
      <Menu {...args} />
      <Pressable accessibilityRole="button" accessibilityLabel="After menu" style={{width: 48, height: 48}} />
    </>
  ),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const item = (name: string) => canvas.getByRole('menuitem', {name: new RegExp('^' + name)});
    await waitFor(() => expect(canvas.getAllByRole('menuitem').length).toBe(4));
    item('Edit').focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(item('Copy')).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', {name: 'After menu'})).toHaveFocus();
    await userEvent.tab({shift: true});
    await expect(item('Edit')).toHaveFocus();
  },
};

/** Opened from a button and closed by choosing, Escape or back, as a caller wires it. */
function FromTrigger(args: React.ComponentProps<typeof Menu>) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onPress={() => setOpen((o) => !o)}>Toggle menu</Button>
      {/* The caller drops the options in the render that closes the menu, as a list built from cleared state does. */}
      <Menu {...args} open={open} options={open ? (args.options ?? []) : []} onSelect={(k) => { args.onSelect?.(k); setOpen(false); }}
        {...(args.onDismiss ? {onDismiss: () => { args.onDismiss?.(); setOpen(false); }} : {})} />
    </>
  );
}
const fromTrigger = {render: (args: React.ComponentProps<typeof Menu>) => <FromTrigger {...args} />, parameters: {controls: {exclude: ['open']}}};
const openFromTrigger = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const trigger = await canvas.findByRole('button', {name: 'Toggle menu'});
  trigger.focus();
  await userEvent.keyboard('{Enter}');
  await canvas.findByRole('menu');
  return trigger;
};

/** Web: the menu fades out instead of vanishing. Leaving, it keeps its last items, takes no pointer, key or focus and is hidden from assistive tech; focus is already back on the trigger. */
export const ExitIsInert: Story = {
  ...fromTrigger,
  args: {onSelect: fn(), onDismiss: fn()},
  play: async ({canvasElement, args}) => {
    const trigger = await openFromTrigger(canvasElement);
    await expectExitIsInert(canvasElement, {
      close: () => userEvent.keyboard('{Escape}'),
      calls: () => (args.onSelect as ReturnType<typeof fn>).mock.calls.length,
      whileLeaving: async (menu) => {
        await expect(trigger).toHaveFocus();
        await expect(menu.querySelectorAll('[role="menuitem"]')).toHaveLength(4);
      },
    });
    await expect(args.onDismiss).toHaveBeenCalledTimes(1);
  },
};
/** Without `onDismiss` the menu does not manage focus, so nothing hands it back: the chosen item still loses it as the menu leaves. */
export const ExitDropsFocusWithoutDismiss: Story = {
  ...fromTrigger,
  args: {onSelect: fn()},
  play: async ({canvasElement, args}) => {
    await openFromTrigger(canvasElement);
    const item = within(canvasElement).getByRole('menuitem', {name: /^Edit/});
    item.focus();
    await expectExitIsInert(canvasElement, {
      close: () => userEvent.keyboard('{Enter}'),
      calls: () => (args.onSelect as ReturnType<typeof fn>).mock.calls.length,
    });
    await expect(args.onSelect).toHaveBeenCalledTimes(1);
  },
};
/** Full motion: the leaving menu fades and sinks a little. */
export const ExitMotion: Story = {
  ...fromTrigger,
  args: {onDismiss: fn()},
  play: async ({canvasElement}) => {
    await openFromTrigger(canvasElement);
    await expectExitIsInert(canvasElement, {
      close: () => userEvent.keyboard('{Escape}'), calls: () => 0,
      whileLeaving: async (menu) => { await expect(new DOMMatrix(getComputedStyle(menu).transform).m42).toBe(4); },
    });
  },
};
/** Reduced motion: the menu still fades, in place. */
export const ExitMotionReduced: Story = {
  ...ExitMotion,
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    await openFromTrigger(canvasElement);
    await expectExitIsInert(canvasElement, {
      close: () => userEvent.keyboard('{Escape}'), calls: () => 0,
      whileLeaving: async (menu) => { await expect(new DOMMatrix(getComputedStyle(menu).transform).m42).toBe(0); },
    });
  },
};

/** Android's back closes a menu inside a Dialog, and only the menu; the next press closes the dialog. */
export const HardwareBackInsideDialog: Story = {
  parameters: {controls: {exclude: ['open']}},
  beforeEach: withHardwareBack,
  render: (args) => <InDialog>{(open, close) => <Menu {...args} open={open} onDismiss={close} />}</InDialog>,
  play: ({canvasElement}) => expectBackClosesInnerFirst(canvasElement, {role: 'menu', name: 'Actions'}),
};
/** A menu that cannot be dismissed (no `onDismiss`) is part of the page: it does not keep back from the Dialog around it. */
export const HardwareBackPassesFixedMenu: Story = {
  parameters: {controls: {exclude: ['open']}},
  beforeEach: withHardwareBack,
  render: function Render(args) {
    const [open, setOpen] = React.useState(true);
    return <Dialog open={open} onDismiss={() => setOpen(false)} headline="Edit post"><Menu {...args} open /></Dialog>;
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('menu');
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
  },
};

/** Web: an open menu inside a Dialog that is leaving takes no pointer either: it leaves with the dialog. */
export const InsideLeavingDialog: Story = {
  ...HardwareBackPassesFixedMenu,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const item = await canvas.findByRole('menuitem', {name: /^Edit/});
    const r = item.getBoundingClientRect();
    const hit = () => item.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    await expect(hit()).toBe(true);
    const hold = holdExit(Animated);
    try {
      pressHardwareBack();
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await waitFor(() => expect(hit()).toBe(false));
      hold.release();
      await waitFor(() => expect(item.isConnected).toBe(false));
    } finally {
      hold.restore();
    }
  },
};

/** Web: an icon passed without a size is 24dp, not the 14px default of an unsized glyph. A size on the icon wins (see Default). */
export const UnsizedIcons: Story = {
  args: {options: [{key: 'run', label: 'Run', icon: <Icon name="directions_run" />}, {key: 'swim', label: 'Swim', icon: <Icon name="pool" />, disabled: true}]},
  play: async ({canvasElement}) => {
    await within(canvasElement).findByRole('menu');
    await expectIconSize(canvasElement);
  },
};

/** A disabled item: its content is onSurface at 38%, faded once, and the row itself is not faded (#210). */
export const DisabledTones: Story = {
  decorators: [withToneProbes],
  args: {options: [{key: 'share', label: 'Share', icon: <Icon name="share" />, trailing: 'S', disabled: true}]},
  play: async ({canvasElement}) => {
    const item = await within(canvasElement).findByRole('menuitem');
    const {content} = await expectDisabledTones(item, {content: 1});
    const on = toneOf(canvasElement, 'onSurface');
    await expect(content[0]!.children).toHaveLength(3);
    for (const n of Array.from(content[0]!.children)) await expect(getComputedStyle(n).color).toBe(on);
  },
};

/* A theme whose corner steps differ from the defaults, so a hard-coded radius is caught. */
function OddCorners({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  const shape = {...theme.shape, extraSmall: 6, medium: 14, large: 22};
  return <ThemeContext.Provider value={{...theme, shape} as any}>{children}</ThemeContext.Provider>;
}
/** The surface takes its corner from the theme (`extraSmall`). */
export const ThemeShape: Story = {
  decorators: [(Story) => <OddCorners><Story /></OddCorners>],
  play: async ({canvasElement}) => {
    await expect(getComputedStyle(await within(canvasElement).findByRole('menu')).borderTopLeftRadius).toBe('6px');
  },
};

/** VoiceOver's escape gesture closes the menu, as Escape does. */
export const EscapeGesture: Story = {
  parameters: {controls: {exclude: ['open']}},
  render: (args) => <InDialog>{(open, close) => <Menu {...args} open={open} onDismiss={close} />}</InDialog>,
  play: ({canvasElement}) => expectEscapeGestureCloses(canvasElement, {role: 'menu', name: 'Actions'}),
};

/** Opened again while it still leaves: it is the same menu, fully usable, and Escape gives focus back to the trigger. */
export const ReopenedWhileLeaving: Story = {
  args: {onSelect: fn()},
  parameters: {controls: {exclude: ['open']}},
  render: function Render(args) {
    const [open, setOpen] = React.useState(false);
    return <><Button onPress={() => setOpen(true)}>Open</Button><Menu {...args} open={open} onDismiss={() => setOpen(false)} /></>;
  },
  play: async ({canvasElement, args}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open'});
    trigger.focus();
    trigger.click();
    const menu = await canvas.findByRole('menu');
    const hold = holdExit(Animated);
    try {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await expect(trigger).toHaveFocus();
      trigger.click();
      await waitFor(() => expect(canvas.getByRole('menu')).toBe(menu));
    } finally {
      hold.restore();
    }
    await waitFor(() => expect(getComputedStyle(menu).opacity).toBe('1'));
    await waitFor(() => expect(canvas.getByRole('menuitem', {name: /Edit/})).toHaveFocus());
    await userEvent.click(canvas.getByRole('menuitem', {name: /Copy/}));
    await expect(args.onSelect).toHaveBeenCalledWith('copy');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(menu.isConnected).toBe(false));
    await expect(trigger).toHaveFocus();
  },
};

/** An item that closes the menu and opens a dialog in one press: when the dialog closes, focus goes to the menu's trigger, not to the page. */
const itemOpensDialog = (dialogFirst: boolean): Story => ({
  parameters: {controls: {exclude: ['open']}},
  render: function Render(args) {
    const [shown, setShown] = React.useState<'none' | 'menu' | 'dialog'>('none');
    const close = () => setShown('none');
    const dialog = <Dialog open={shown === 'dialog'} headline="Copy to" onDismiss={close} actions={<Button variant="text" onPress={close}>Cancel</Button>}>Choose a folder.</Dialog>;
    return (
      <View style={{height: 360}}>
        {dialogFirst ? dialog : null}
        <Button onPress={() => setShown('menu')}>Open</Button>
        <Menu {...args} open={shown === 'menu'} onDismiss={close} onSelect={() => setShown('dialog')} />
        {dialogFirst ? null : dialog}
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open'});
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('menuitem', {name: /Edit/})).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    const dialog = await canvas.findByRole('dialog', {name: 'Copy to'});
    await waitFor(() => expect(within(dialog).getByRole('button', {name: 'Cancel'})).toHaveFocus());
    await waitFor(() => expect(canvas.queryByRole('menu', {hidden: true})).toBeNull());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(dialog.isConnected).toBe(false));
    await expect(trigger).toHaveFocus();
  },
});
export const ItemOpensDialog = itemOpensDialog(false);
/** The same with the dialog rendered before the menu, so it opens before the menu has let go of focus. */
export const ItemOpensDialogRenderedFirst = itemOpensDialog(true);

/**
 * While the browser moves focus for a Tab, nothing has it for a moment. A leaving menu that unmounts just then must not
 * give focus to its trigger, behind the dialog that its item opened.
 */
export const UnmountKeepsFocusInDialog: Story = {
  ...itemOpensDialog(false),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open'});
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(canvas.getByRole('menuitem', {name: /Edit/})).toHaveFocus());
    const hold = holdExit(Animated);
    try {
      await userEvent.keyboard('{Enter}');
      const cancel = await canvas.findByRole('button', {name: 'Cancel'});
      await waitFor(() => expect(cancel).toHaveFocus());
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      cancel.blur();
      hold.release();
      await waitFor(() => expect(canvas.queryByRole('menu', {hidden: true})).toBeNull());
      await expect(trigger).not.toHaveFocus();
      cancel.focus();
    } finally {
      hold.restore();
    }
  },
};

/** A disabled first item: focus lands on the first item that works. */
export const FirstItemDisabled: Story = {
  args: {onDismiss: fn(), options: [{key: 'x', label: 'Unavailable', disabled: true}, {key: 'y', label: 'Share'}]},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(within(canvasElement).getByRole('menuitem', {name: 'Share'})).toHaveFocus());
  },
};

/** Space chooses the focused item, as Enter does (react-native-web presses only `role="button"` on Space). */
export const SpaceChooses: Story = {
  args: {onSelect: fn(), options: [{key: 'edit', label: 'Edit'}, {key: 'share', label: 'Share'}]},
  play: async ({canvasElement, args}) => {
    within(canvasElement).getByRole('menuitem', {name: 'Edit'}).focus();
    await userEvent.keyboard(' ');
    await expect(args.onSelect).toHaveBeenCalledTimes(1);
    await expect(args.onSelect).toHaveBeenCalledWith('edit');
  },
};

/** A divider separates two items, so the last item draws none. */
export const NoTrailingDivider: Story = {
  args: {options: options.map((o) => ({...o, divider: true}))},
  play: async ({canvas}) => {
    const menu = await canvas.findByRole('menu');
    await expect(within(menu).getAllByRole('separator')).toHaveLength(options.length - 1);
  },
};
