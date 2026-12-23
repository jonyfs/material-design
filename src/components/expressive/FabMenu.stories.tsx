import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, waitFor, within} from 'storybook/test';
import {Animated, View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {expectPointerLayers, findStateLayers} from '../../testing/expectStateLayer';
import {countAnimated} from '../../testing/motionProbe';
import {accessibilityEscape} from '../../testing/accessibilityEscape';
import {holdExit} from '../../testing/holdExit';
import {Button} from '../buttons/Button';
import {FabMenu} from './FabMenu';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';
import {Icon} from '../core/Icon';

const items = [
  {key: 'note', label: 'New note', icon: <Icon name="edit_note" />},
  {key: 'photo', label: 'Add photo', icon: <Icon name="photo_camera" />},
  {key: 'file', label: 'Upload file', icon: <Icon name="upload_file" />},
];

const meta = {
  title: 'Expressive/FabMenu',
  tags: ['autodocs'],
  component: FabMenu,
  args: {items, open: false, icon: <Icon name="add" />, closeIcon: <Icon name="close" />},
  argTypes: {open: {control: 'boolean'}, onToggle: {action: 'toggle'}},
} satisfies Meta<typeof FabMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Open: Story = {args: {open: true}};
/** Holds `open` itself, starting from the control. */
function Live(args: React.ComponentProps<typeof FabMenu>) {
  const [open, setOpen] = React.useState(!!args.open);
  React.useEffect(() => setOpen(!!args.open), [args.open]);
  return <FabMenu {...args} open={open} onToggle={() => { setOpen((o) => !o); args.onToggle?.(); }} />;
}
export const Interactive: Story = {render: (args) => <Live {...args} />};

/** Web: the trigger is a menu button that reports whether it is open. */
export const AriaExpanded: Story = {
  play: async ({canvasElement}) => {
    const t = await within(canvasElement).findByRole('button', {name: 'Open menu'});
    await expect(t).toHaveAttribute('aria-haspopup', 'menu');
    await expect(t).toHaveAttribute('aria-expanded', 'false');
  },
};
/** Open, the trigger keeps its name: the expanded state is what changes, so the button is not a different one to a screen reader. */
export const AriaExpandedOpen: Story = {
  args: {open: true},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Open menu'})).toHaveAttribute('aria-expanded', 'true');
  },
};

/** The accessible name of the trigger can be replaced. */
export const OpenLabelOverride: Story = {
  args: {openLabel: 'Show actions'},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('button', {name: 'Show actions'})).toBeTruthy();
  },
};

/** An item is 56dp at least and grows with its label at large text sizes instead of letting it overflow the pill. */
export const ItemGrowsWithText: Story = {
  args: {open: true},
  play: async ({canvasElement}) => {
    const item = within(canvasElement).getAllByRole('menuitem')[0];
    const name = item.getAttribute('aria-label');
    const label = Array.from(item.querySelectorAll<HTMLElement>('*')).find((e) => e.childElementCount === 0 && e.textContent === name) as HTMLElement;
    await expectGrowsWithText(item, label, 56);
  },
};

/** Opened from the keyboard: focus goes to the first item, arrows, Home and End move it, Escape closes and gives it back. */
export const Keyboard: Story = {
  args: {onToggle: fn()},
  render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent, args}) => {
    const trigger = canvas.getByRole('button', {name: 'Open menu'});
    const item = (name: string) => canvas.getByRole('menuitem', {name});
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await expect(await canvas.findByRole('menu', {name: 'Open menu'})).toBeInTheDocument();
    await waitFor(() => expect(item('New note')).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(item('Add photo')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(item('Upload file')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(item('New note')).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}{Home}');
    await expect(item('New note')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    await waitFor(() => expect(trigger).toHaveFocus());
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(args.onToggle).toHaveBeenCalledTimes(2);
  },
};

/** Escape also closes it from the trigger, and in a menu that was open from the start, which does not take focus from the page. */
export const EscapeFromTheTrigger: Story = {
  args: {open: true, onToggle: fn()},
  render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent, args}) => {
    await expect(canvas.getAllByRole('menuitem')).toHaveLength(3);
    await expect(canvas.getAllByRole('menuitem')).not.toContain(document.activeElement);
    const trigger = canvas.getByRole('button', {name: 'Open menu'});
    trigger.focus();
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(args.onToggle).toHaveBeenCalledTimes(1);
  },
};

function Roles({children}: {children: React.ReactNode}) {
  const {colors} = useTheme();
  return (
    <View>
      <View testID="container" style={{width: 1, height: 1, backgroundColor: colors.primaryContainer}} />
      <View testID="content" style={{width: 1, height: 1, backgroundColor: colors.onPrimaryContainer}} />
      {children}
    </View>
  );
}
const colorOf = (el: Element) => getComputedStyle(el).backgroundColor;

/** Items are full-radius pills in the primary container pair, icon included, with the state layer and a ring that fits the gap to the next pill. */
export const ItemsAreTintedPills: Story = {
  args: {open: true},
  render: (args) => <Roles><FabMenu {...args} /></Roles>,
  play: async ({canvas, userEvent}) => {
    const all = canvas.getAllByRole('menuitem') as HTMLElement[];
    const first = all[0]!;
    await expect(colorOf(first)).toBe(colorOf(canvas.getByTestId('container')));
    const texts = [...first.querySelectorAll('*')].filter((e) => e.childElementCount === 0 && e.textContent);
    await expect(texts.length).toBeGreaterThanOrEqual(2);
    for (const t of texts) await expect(getComputedStyle(t).color).toBe(colorOf(canvas.getByTestId('content')));
    const gap = all[1]!.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
    await expect(Math.round(gap)).toBe(4);
    await expectPointerLayers(first);
    await userEvent.keyboard('{Shift}');
    first.focus();
    await waitFor(() => expect(first.querySelector('[data-focus-ring="outer-visible"]')).not.toBeNull());
    await expect(findStateLayers(first)).not.toHaveLength(0);
    const ring = first.querySelector('[data-focus-ring]')!.getBoundingClientRect();
    await expect(ring.bottom).toBeLessThanOrEqual(all[1]!.getBoundingClientRect().top + 0.5);
  },
};

/** What opening the menu does: the wait before each item, and whether the items carry a transform. */
async function openAndWatch(canvas: any, userEvent: any) {
  const delays: number[] = [];
  const real = window.setTimeout;
  const probe = countAnimated(Animated);
  (window as any).setTimeout = (run: any, ms?: number, ...rest: any[]) => {
    if (typeof ms === 'number' && ms % 40 === 0 && ms <= 80) delays.push(ms);
    return real(run, ms, ...rest);
  };
  try {
    await userEvent.click(canvas.getByRole('button', {name: 'Open menu'}));
    await canvas.findByRole('menu');
    const rows = () => (canvas.getAllByRole('menuitem') as HTMLElement[]).map((el) => el.parentElement!);
    const moved = rows().map((r) => r.style.transform);
    await waitFor(() => rows().forEach((r) => expect(getComputedStyle(r).opacity).toBe('1')));
    return {delays, moved, springs: probe.calls.spring};
  } finally {
    probe.restore();
    window.setTimeout = real;
  }
}

/** The item nearest the FAB comes first, each next one 40ms later, fading and rising. */
export const Staggered: Story = {
  globals: {motion: 'full'},
  render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent}) => {
    const {delays, moved} = await openAndWatch(canvas, userEvent);
    for (const ms of [80, 40]) await expect(delays).toContain(ms);
    await expect(delays.indexOf(80)).toBeLessThan(delays.lastIndexOf(40));
    await expect(moved.every((t) => t.includes('translateY'))).toBe(true);
  },
};

/** Reduced motion: the same stagger, fading only. */
export const StaggeredReducedMotion: Story = {
  globals: {motion: 'reduced'},
  render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent}) => {
    const {delays, moved} = await openAndWatch(canvas, userEvent);
    for (const ms of [80, 40]) await expect(delays).toContain(ms);
    await expect(moved.every((t) => t === '')).toBe(true);
  },
};

/** Without an `icon` the trigger shows the add glyph instead of nothing. */
export const DefaultIcon: Story = {
  args: {icon: undefined, closeIcon: undefined},
  play: async ({canvas}) => { await expect(canvas.getByRole('button').textContent).toBe('add'); },
};

/** VoiceOver's escape gesture closes the open menu, as Escape does, and does nothing while it is closed. */
export const EscapeGesture: Story = {
  args: {onToggle: fn()},
  render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent, args}) => {
    const trigger = canvas.getByRole('button', {name: 'Open menu'});
    const wrap = trigger.parentElement!;
    await expect(accessibilityEscape(wrap)).toBe(false);
    await userEvent.click(trigger);
    await canvas.findByRole('menu');
    await expect(accessibilityEscape(wrap)).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('menu')).toBeNull());
    await expect(args.onToggle).toHaveBeenCalledTimes(2);
  },
};

/** Holds `open`, and a button takes the items away or gives them back, so a story can do it while the menu moves. */
function ItemsComeAndGo(args: React.ComponentProps<typeof FabMenu>) {
  const [filled, setFilled] = React.useState(true);
  return (
    <View style={{gap: 16, alignItems: 'flex-start'}}>
      <Button onPress={() => setFilled((f) => !f)}>Swap items</Button>
      <Live {...args} items={filled ? args.items : []} />
    </View>
  );
}

/** Items that go away while the menu fades, and come back later, find it at rest: gone if it was closing, opaque if it was opening. */
export const ItemsLeaveMidway: Story = {
  parameters: {a11y: {test: 'error'}},
  globals: {motion: 'full'},
  render: (args) => <ItemsComeAndGo {...args} />,
  play: async ({canvas, userEvent}) => {
    const trigger = await canvas.findByRole('button', {name: 'Open menu'});
    const swap = canvas.getByRole('button', {name: 'Swap items'});
    const menu = () => canvas.queryByRole('menu', {hidden: true});
    for (const toward of [1, 0] as const) {
      const hold = holdExit(Animated, toward);
      try {
        await userEvent.click(trigger);
        await waitFor(() => expect(getComputedStyle(menu()!).opacity).toBe('0.5'));
        await userEvent.click(swap);
        await waitFor(() => expect(menu()).toBeNull());
        await userEvent.click(swap);
        if (toward === 1) await waitFor(() => expect(getComputedStyle(menu()!).opacity).toBe('1'));
        else await expect(menu()).toBeNull();
      } finally {
        hold.restore();
      }
    }
  },
};
