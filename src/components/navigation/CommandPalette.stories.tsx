import React from 'react';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from 'react-native';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Button} from '../buttons/Button';
import {CommandPalette, type Command} from './CommandPalette';
import {narrow, narrowRtl} from './storyFrames';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {expectPointerLayers, expectActiveRow, expectNoActiveIndicator} from '../../testing/expectStateLayer';

const commands: Command[] = [
  {id: 'home', label: 'Go to Dashboard', group: 'Go to', icon: 'home', shortcut: 'G D'},
  {id: 'users', label: 'Go to Users', group: 'Go to', icon: 'person', shortcut: 'G U', keywords: 'people accounts'},
  {id: 'new', label: 'Create project', group: 'Create', icon: 'add', shortcut: 'C P'},
  {id: 'invite', label: 'Invite teammate', group: 'Create', icon: 'mail'},
  {id: 'settings', label: 'Open settings', group: 'Settings', icon: 'settings', shortcut: '⌘,'},
];

const meta = {
  title: 'Navigation/CommandPalette',
  tags: ['autodocs'],
  component: CommandPalette,
  args: {open: true, commands, placeholder: 'Search commands', emptyText: 'No matching commands'},
  argTypes: {
    open: {control: 'boolean'},
    placeholder: {control: 'text'},
    emptyText: {control: 'text'},
  },
  decorators: [
    (Story) => (
      <View style={{minHeight: 480, position: 'relative'}}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof CommandPalette>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoGroups: Story = {
  args: {commands: commands.map(({group, ...c}) => c)},
};
export const Empty: Story = {args: {commands: []}};

/** The backdrop is the theme scrim token at 32% opacity (as Dialog), not a literal rgba, and the panel stays opaque. */
export const ScrimToken: Story = {
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    await waitFor(() => {
      const fill = [...canvasElement.querySelectorAll<HTMLElement>('*')].find((n) => getComputedStyle(n).opacity === '0.32' && getComputedStyle(n).backgroundColor === 'rgb(0, 0, 0)');
      expect(fill).toBeTruthy();
    });
    expect(getComputedStyle(panel).opacity).toBe('1');
  },
};

/** Open and close the palette from a button; Escape and the scrim also close it. */
export const Interactive: Story = {
  args: {open: false},
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    /* minHeight: the scrim is absolutely positioned and fills this View, its nearest positioned
       ancestor, so the View has to be as tall as the decorator for the scrim to cover the story. */
    return (
      <View style={{minHeight: 480}}>
        <Button onPress={() => setOpen(true)}>Open palette</Button>
        <CommandPalette {...args} open={open} onClose={() => setOpen(false)} />
      </View>
    );
  },
};

const longCommands: Command[] = [
  {id: 'a', label: 'Go to the billing dashboard and review last month’s unpaid invoices', group: 'Go to', icon: 'receipt_long', shortcut: 'G B'},
  {id: 'b', label: 'Create project', group: 'Create', icon: 'add', shortcut: '⌘⇧N'},
];
/** A long command with a shortcut at 320dp: the label wraps and the shortcut keeps its box. */
export const LongLabelNarrow: Story = {args: {commands: longCommands}, decorators: [narrow]};
export const LongLabelNarrowRtl: Story = {args: {commands: longCommands}, decorators: [narrowRtl]};

/** Focus returns to the trigger however the palette closes: Escape, a click on the scrim, Enter on an item and a mouse click on an item. After Enter it must stay closed. */
export const FocusReturn: Story = {
  ...Interactive,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open palette'});
    const opened = async () => { await userEvent.click(trigger); return canvas.findByRole('combobox'); };
    const closedWithFocusOnTrigger = async () => {
      await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
      await new Promise((r) => setTimeout(r, 150)); // a reopen from a stray keypress would land here
      expect(canvas.queryByRole('dialog')).toBeNull();
      expect(trigger).toHaveFocus();
    };
    let field = await opened();
    await waitFor(() => expect(field).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await closedWithFocusOnTrigger();
    await opened();
    await userEvent.click(canvas.getByLabelText('Close command palette'));
    await closedWithFocusOnTrigger();
    field = await opened();
    await userEvent.type(field, 'cre');
    await userEvent.keyboard('{Enter}');
    await closedWithFocusOnTrigger();
    await opened();
    await userEvent.click(await canvas.findByRole('option', {name: /Create project/}));
    await closedWithFocusOnTrigger();
  },
};

/** The accessible name of the backdrop close button can be replaced. */
export const CloseLabelOverride: Story = {
  args: {open: true, onClose: () => {}, closeLabel: 'Dismiss palette'},
  play: async () => {
    await expect(await within(document.body).findByRole('button', {name: 'Dismiss palette'})).toBeTruthy();
  },
};

/** The dialog's accessible name and the Escape key hint are props, so an app can translate them. */
export const TranslatedLabels: Story = {
  args: {label: 'Quick actions', escapeHint: 'Esc key'},
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    await expect(panel).toHaveAccessibleName('Quick actions');
    await expect(within(panel).getByText('Esc key')).toBeTruthy();
  },
};

/** Web: hover and press tint a command row with the state-layer tokens. The keyboard-active row is covered by ActiveRow. */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    const rows = await within(canvasElement).findAllByRole('option');
    await expectPointerLayers(rows[2]);
  },
};

const activeRow: Story['play'] = async ({canvasElement}) => {
  const canvas = within(canvasElement);
  const input = await canvas.findByRole('combobox');
  await waitFor(() => expect(input).toHaveFocus());
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  const rows = canvas.getAllByRole('option');
  await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', rows[2].id));
  await expectActiveRow(rows[2]);
  /* The pointer moves the active row too, but paints only the hover layer. */
  await userEvent.hover(rows[3]);
  await expectNoActiveIndicator(rows[3]);
};

/** Web: DOM focus stays in the input, so the active row is driven by the index and shows the focus layer and a 3:1 ring after arrow keys, but not under the pointer. */
export const ActiveRow: Story = {play: activeRow};
export const ActiveRowDark: Story = {globals: {mode: 'dark'}, play: activeRow};
// Gate for #216: the active row's shortcut must keep 4.5:1 in dark mode. Without a play step the first row is active, as in Default.
export const DefaultDarkContrast: Story = {globals: {mode: 'dark'}, parameters: {a11y: {test: 'error'}}};

/** Web: one polite live region stays mounted and says how many commands match while typing, or the empty text when
 *  none do, so a screen reader hears the result of each keystroke (#220). The count wording is a prop. */
export const ResultCountAnnounced: Story = {
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    const regions = () => [...panel.querySelectorAll<HTMLElement>('[aria-live="polite"]')];
    await expect(regions()).toHaveLength(1);
    const region = regions()[0]!;
    await expect(region.textContent).toBe('');
    const input = within(panel).getByRole('combobox');
    await userEvent.type(input, 'go to');
    await waitFor(() => expect(region.textContent).toBe('2 commands'));
    await userEvent.type(input, 'x');
    await waitFor(() => expect(region.textContent).toBe('No matching commands'));
    await expect(regions()).toHaveLength(1);
  },
};

/** Web: the region waits until typing pauses (about 300ms) before it changes, so a screen reader hears the count for
 *  the query, not one count per keystroke. */
export const ResultCountDebounced: Story = {
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    const region = panel.querySelector<HTMLElement>('[aria-live="polite"]')!;
    await userEvent.type(within(panel).getByRole('combobox'), 'go to');
    await expect(region.textContent).toBe('');
    await waitFor(() => expect(region.textContent).toBe('2 commands'), {timeout: 1500});
  },
};

/** Web: clearing the query empties the region at once, and the old count does not come back with the next query. */
export const ResultCountForgottenWhenCleared: Story = {
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    const region = panel.querySelector<HTMLElement>('[aria-live="polite"]')!;
    const input = within(panel).getByRole('combobox');
    await userEvent.type(input, 'go to');
    await waitFor(() => expect(region.textContent).toBe('2 commands'), {timeout: 1500});
    await userEvent.clear(input);
    await expect(region.textContent).toBe('');
    await userEvent.type(input, 'o');
    /* Not `toBe('')`: on a slow machine the new count may already be there. */
    await expect(region.textContent).not.toBe('2 commands');
    await waitFor(() => expect(region.textContent).toBe('4 commands'), {timeout: 1500});
  },
};

/** Web: the visible "Esc" hint is hidden from assistive tech: it is a picture of a key, and the dialog already
 *  closes on Escape. Read out, it lands between the field and the results as a stray word. */
export const EscapeHintHidden: Story = {
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    const hint = within(panel).getByText('Esc');
    await expect(hint).toHaveAttribute('aria-hidden', 'true');
  },
};

/** Every word the palette says comes from one `labels` object, as Pagination and Breadcrumbs take theirs. */
export const LabelsObject: Story = {
  args: {
    placeholder: undefined,
    emptyText: undefined,
    labels: {
      dialog: 'Quick actions',
      placeholder: 'Type a command',
      empty: 'Nothing found',
      close: 'Dismiss',
      escapeHint: 'Esc key',
      results: (n: number) => `${n} found`,
    },
  },
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    await expect(panel).toHaveAccessibleName('Quick actions');
    await expect(within(canvasElement).getByRole('button', {name: 'Dismiss'})).toBeTruthy();
    await expect(within(panel).getByText('Esc key')).toBeTruthy();
    const input = within(panel).getByRole('combobox');
    await expect(input).toHaveAttribute('placeholder', 'Type a command');
    const region = panel.querySelector<HTMLElement>('[aria-live="polite"]')!;
    await userEvent.type(input, 'invite');
    await waitFor(() => expect(region.textContent).toBe('1 found'), {timeout: 1500});
    await userEvent.type(input, 'zzz');
    await waitFor(() => expect(within(panel).getAllByText('Nothing found').length).toBeGreaterThan(0), {timeout: 1500});
  },
};

/** The count wording is translatable. */
export const ResultCountTranslated: Story = {
  args: {resultsText: (n: number) => `${n} result${n === 1 ? '' : 's'} found`},
  play: async ({canvasElement}) => {
    const panel = await within(canvasElement).findByRole('dialog');
    await userEvent.type(within(panel).getByRole('combobox'), 'invite');
    await waitFor(() => expect(panel.querySelector('[aria-live="polite"]')!.textContent).toBe('1 result found'));
  },
};

function BackDemo(args: React.ComponentProps<typeof CommandPalette>) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button onPress={() => setOpen(true)}>Open palette</Button>
      <CommandPalette {...args} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
/** Android's hardware back closes the palette; closed, the press is left to the app. */
export const HardwareBackCloses: Story = {
  parameters: {controls: {exclude: ['open', 'onClose']}},
  beforeEach: withHardwareBack,
  render: (args) => <BackDemo {...args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Open palette'}));
    await canvas.findByRole('dialog');
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    await expect(pressHardwareBack()).toBe(false);
  },
};

function CaretTheme({children}: {children: React.ReactNode}) {
  const base = useTheme();
  return <ThemeContext.Provider value={{...base, colors: {...base.colors, primary: '#123456'}}}>{children}</ThemeContext.Provider>;
}

/** The caret is the primary colour on the web too, where react-native-web ignores `cursorColor`. */
export const PrimaryCaret: Story = {
  render: (args) => <CaretTheme><CommandPalette {...args} /></CaretTheme>,
  play: async ({canvas}) => {
    const input = await canvas.findByRole('combobox');
    await expect(getComputedStyle(input).caretColor).toBe('rgb(18, 52, 86)');
  },
};

/** The state layer of the selected row takes that row's content colour, `onSecondaryContainer`. */
export const SelectedRowLayerColour: Story = {
  render: (args) => <SecondaryInk><CommandPalette {...args} /></SecondaryInk>,
  play: async ({canvas, userEvent: user}) => {
    const row = (await canvas.findAllByRole('option'))[0]!;
    await user.hover(row);
    await waitFor(() => expect([...row.querySelectorAll('div')].map((d) => getComputedStyle(d).backgroundColor)).toContain('rgb(18, 52, 86)'));
  },
};

function SecondaryInk({children}: {children: React.ReactNode}) {
  const base = useTheme();
  return <ThemeContext.Provider value={{...base, colors: {...base.colors, onSecondaryContainer: '#123456'}}}>{children}</ThemeContext.Provider>;
}
