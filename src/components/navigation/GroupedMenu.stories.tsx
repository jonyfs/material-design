import React from 'react';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {GroupedMenu, type GroupedMenuGroup} from './GroupedMenu';
import {Icon} from '../core/Icon';
import {Button} from '../buttons/Button';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {expectExitIsInert} from '../../testing/expectExitIsInert';
import {expectIconSize} from '../../testing/expectIconSize';
import {withHardwareBack} from '../../testing/hardwareBack';
import {InDialog, expectBackClosesInnerFirst, expectEscapeGestureCloses} from '../../testing/menuInDialog';
import {toneOf, withToneProbes} from '../../testing/ToneProbes';
import {expectTextInside} from '../../testing/expectTextInside';
import {narrow, narrowRtl} from './storyFrames';

const groups: GroupedMenuGroup[] = [
  {key: 'view', label: 'Layout', selectionMode: 'single', selected: ['list'], items: [
    {key: 'list', label: 'List'}, {key: 'grid', label: 'Grid'}, {key: 'compact', label: 'Compact'},
  ]},
  {key: 'show', label: 'Show', selectionMode: 'multiple', selected: ['sender', 'preview'], items: [
    {key: 'sender', label: 'Sender'}, {key: 'preview', label: 'Preview'}, {key: 'avatars', label: 'Avatars', disabled: true},
  ]},
  {key: 'actions', label: 'Actions', items: [
    {key: 'refresh', label: 'Refresh', icon: <Icon name="refresh" size={20} />, trailing: 'R'},
    {key: 'settings', label: 'Settings', icon: <Icon name="settings" size={20} />},
  ]},
];

const meta = {
  title: 'Navigation/GroupedMenu',
  tags: ['autodocs'],
  component: GroupedMenu,
  args: {open: true, groups},
  argTypes: {
    open: {control: 'boolean'},
    onSelectionChange: {action: 'selectionChange'},
    onAction: {action: 'action'},
    onDismiss: {action: 'dismiss'},
  },
} satisfies Meta<typeof GroupedMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The menu is controlled; this keeps the groups' selections and takes `groups` back when the control edits them. */
function Live(args: React.ComponentProps<typeof GroupedMenu>) {
  const [state, setState] = React.useState(args.groups);
  React.useEffect(() => setState(args.groups), [args.groups]);
  return (
    <GroupedMenu
      {...args}
      groups={state}
      onSelectionChange={(k, sel) => {
        setState((gs) => gs.map((g) => (g.key === k ? {...g, selected: sel} : g)));
        args.onSelectionChange?.(k, sel);
      }}
    />
  );
}

export const Default: Story = {render: (args) => <Live {...args} />};
export const Closed: Story = {args: {open: false}, render: (args) => <Live {...args} />};
export const LongLabelsNarrow: Story = {
  decorators: [narrow],
  args: {groups: [{key: 'g', label: 'A heading that is quite long for a menu', selectionMode: 'multiple', selected: [], items: [
    {key: 'a', label: 'Include messages from every folder, including archived ones'},
    {key: 'b', label: 'Short'},
  ]}]},
  render: (args) => <Live {...args} />,
  play: ({canvasElement}) => expectTextInside(canvasElement, '[role^="menuitem"]'),
};
export const NarrowRtl: Story = {decorators: [narrowRtl], render: (args) => <Live {...args} />, play: ({canvasElement}) => expectTextInside(canvasElement, '[role^="menuitem"]')};

/** Web: hover, keyboard focus and press tint an item with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10), shaped like the item. A checked item keeps its container. */
export const StateLayers: Story = {
  render: (args) => <Live {...args} />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="menuitem"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="menuitem"]')[0], {programmaticFocus: true});
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="menuitemradio"]')[1], {programmaticFocus: true});
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="menuitemcheckbox"]')[1], {programmaticFocus: true});
  },
};

/** Opened from a button, closed with Escape. */
function FromTrigger(args: React.ComponentProps<typeof GroupedMenu>) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onPress={() => setOpen((o) => !o)}>Toggle menu</Button>
      <GroupedMenu {...args} open={open} groups={open ? args.groups : []} onDismiss={() => { args.onDismiss?.(); setOpen(false); }} />
    </>
  );
}
/** Web: the menu fades out instead of vanishing. Leaving, it keeps its last groups, takes no pointer, key or focus and is hidden from assistive tech. */
export const ExitIsInert: Story = {
  args: {onSelectionChange: fn(), onAction: fn(), onDismiss: fn()},
  parameters: {controls: {exclude: ['open']}},
  render: (args) => <FromTrigger {...args} />,
  play: async ({canvasElement, args}) => {
    const trigger = await within(canvasElement).findByRole('button', {name: 'Toggle menu'});
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await expectExitIsInert(canvasElement, {
      close: () => userEvent.keyboard('{Escape}'),
      calls: () => [args.onSelectionChange, args.onAction].reduce((n, f) => n + (f as ReturnType<typeof fn>).mock.calls.length, 0),
      whileLeaving: async (menu) => {
        await expect(trigger).toHaveFocus();
        await expect(menu.querySelectorAll('[role^="menuitem"]')).toHaveLength(8);
      },
    });
  },
};

/** Android's back closes a menu inside a Dialog, and only the menu; the next press closes the dialog. */
export const HardwareBackInsideDialog: Story = {
  parameters: {controls: {exclude: ['open']}},
  beforeEach: withHardwareBack,
  render: (args) => <InDialog>{(open, close) => <GroupedMenu {...args} open={open} onDismiss={close} />}</InDialog>,
  play: ({canvasElement}) => expectBackClosesInnerFirst(canvasElement, {role: 'menu', name: 'Menu'}),
};

/** Disabled items (#210): content is onSurface at 38%, a checked one keeps a container at onSurface 12%, and neither fades the row. */
export const DisabledTones: Story = {
  decorators: [withToneProbes],
  args: {groups: [{key: 'show', label: 'Show', selectionMode: 'multiple', selected: ['on'], items: [
    {key: 'on', label: 'Checked', trailing: 'C', disabled: true}, {key: 'off', label: 'Unchecked', disabled: true},
  ]}]},
  play: async ({canvasElement}) => {
    const [on, off] = await within(canvasElement).findAllByRole('menuitemcheckbox');
    const tone = toneOf(canvasElement, 'onSurface');
    const checked = await expectDisabledTones(on!, {content: 1, container: 1});
    await expect(getComputedStyle(on!).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    await expect(getComputedStyle(checked.container[0]!).backgroundColor).toBe(tone);
    await expect(getComputedStyle(within(on!).getByText('Checked')).color).toBe(tone);
    await expect(getComputedStyle(within(on!).getByText('C')).color).toBe(tone);
    await expect(getComputedStyle(within(on!).getByText('check')).color).toBe(tone);
    await expectDisabledTones(off!, {content: 1});
  },
};

/** Web: an icon passed without a size is 24dp, not the 14px default of an unsized glyph. */
export const UnsizedIcons: Story = {
  args: {groups: [{key: 'a', items: [{key: 'refresh', label: 'Refresh', icon: <Icon name="refresh" />}]}]},
  play: async ({canvasElement}) => {
    await within(canvasElement).findByRole('menu');
    await expectIconSize(canvasElement);
  },
};

/* A theme whose corner steps differ from the defaults, so a hard-coded radius is caught. */
function OddCorners({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  const shape = {...theme.shape, extraSmall: 6, medium: 14, large: 22};
  return <ThemeContext.Provider value={{...theme, shape} as any}>{children}</ThemeContext.Provider>;
}
/** The corners come from the theme: `large` for the surface and its groups, `medium` for an item and its state layer. */
export const ThemeShape: Story = {
  decorators: [(Story) => <OddCorners><Story /></OddCorners>],
  play: async ({canvasElement}) => {
    const corner = (n: Element) => getComputedStyle(n).borderTopLeftRadius;
    const menu = await within(canvasElement).findByRole('menu');
    await expect(corner(menu)).toBe('22px');
    await expect(corner(menu.querySelector('[role="group"]')!)).toBe('22px');
    await expect(corner(menu.querySelector('[role="menuitemradio"]')!)).toBe('14px');
    await expectStateLayers(menu.querySelectorAll<HTMLElement>('[role="menuitemradio"]')[1]!, {radius: 14, programmaticFocus: true});
  },
};

/** VoiceOver's escape gesture closes the menu, as Escape does. */
export const EscapeGesture: Story = {
  parameters: {controls: {exclude: ['open']}},
  render: (args) => <InDialog>{(open, close) => <GroupedMenu {...args} open={open} onDismiss={close} />}</InDialog>,
  play: ({canvasElement}) => expectEscapeGestureCloses(canvasElement, {role: 'menu', name: 'Menu'}),
};

/** A disabled first item: focus still lands in the menu, on the first item that works. */
export const FirstItemDisabled: Story = {
  args: {onDismiss: fn(), groups: [{key: 'a', items: [{key: 'x', label: 'Unavailable', disabled: true}, {key: 'y', label: 'Share'}]}]},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(within(canvasElement).getByRole('menuitem', {name: 'Share'})).toHaveFocus());
  },
};

/** Space chooses a plain action too, not only a checkbox or radio item. */
export const SpaceRunsAnAction: Story = {
  args: {onAction: fn()},
  play: async ({canvasElement, args}) => {
    within(canvasElement).getByRole('menuitem', {name: /Refresh/}).focus();
    await userEvent.keyboard(' ');
    await expect(args.onAction).toHaveBeenCalledTimes(1);
    await expect(args.onAction).toHaveBeenCalledWith('refresh', 'actions');
  },
};
