import React from 'react';
import {View, Text, Animated} from '../../rn';
import {holdExit} from '../../testing/holdExit';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from '../buttons/Button';
import {Snackbar} from './Snackbar';
import {expect, spyOn, userEvent, waitFor, within} from 'storybook/test';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {asIOS} from '../../testing/asIOS';
import {expectStateLayers} from '../../testing/expectStateLayer';

const meta = {
  title: 'Collections/Snackbar',
  tags: ['autodocs'],
  component: Snackbar,
  args: {children: 'Conversation archived', inline: true, multiline: false, showClose: false},
  argTypes: {
    multiline: {control: 'boolean'},
    showClose: {control: 'boolean'},
    inline: {control: 'boolean'},
  },
} satisfies Meta<typeof Snackbar>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(props: React.ComponentProps<typeof Snackbar>) {
  const [open, setOpen] = React.useState(false);
  return (
    <View style={{gap: 16}}>
      <Button onPress={() => setOpen(true)}>Show snackbar</Button>
      <Snackbar {...props} open={open} onDismiss={() => setOpen(false)} />
    </View>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const WithAction: Story = {args: {action: {label: 'Undo'}}, render: (args) => <Demo {...args} />};
export const WithClose: Story = {args: {action: {label: 'Undo'}, showClose: true}, render: (args) => <Demo {...args} />};
export const Multiline: Story = {
  args: {multiline: true, action: {label: 'Retry'}, children: 'Could not sync your changes. Check your connection and try again.'},
  render: (args) => <Demo {...args} />,
};
export const LongMessage: Story = {
  args: {multiline: true, showClose: true, action: {label: 'Undo'}, children: 'Conversation archived. It will stay in All mail and can be found by searching, but it will no longer appear in your inbox.'},
  render: (args) => <Demo {...args} />,
};

/**
 * A host (or an app doing `toast?.msg ?? ''`) clears message and action the moment it closes. The exiting
 * bar must keep the last message and action for the whole fade instead of going empty.
 */
function ClearsOnClose() {
  const [shown, setShown] = React.useState<{msg: string} | undefined>({msg: 'Conversation archived'});
  return (
    <Snackbar
      inline
      open={!!shown}
      showClose
      onDismiss={() => setShown(undefined)}
      action={shown ? {label: 'Undo'} : undefined}>
      {shown?.msg}
    </Snackbar>
  );
}
export const ExitKeepsLastMessage: Story = {
  render: () => <ClearsOnClose />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', {name: 'Close'})).click(); // synchronous: the 200ms exit is still running
    await step('the exiting bar still shows the last message and action', async () => {
      await expect(canvas.getByText('Conversation archived')).toBeInTheDocument();
      await expect(canvas.getByRole('button', {name: 'Undo'})).toBeInTheDocument();
    });
    await step('then it is gone', async () => {
      await waitFor(() => expect(canvas.queryByText('Conversation archived')).toBeNull());
    });
  },
};

/**
 * Leaving takes the exit duration token (short4, 200ms). The exit is held half way (see `holdExit`): the bar
 * is still mounted and inert, then it is released and gone, leaving the empty live region.
 */
export const ExitMotion: Story = {
  render: () => <ClearsOnClose />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const hold = holdExit(Animated);
    try {
      (await canvas.findByRole('button', {name: 'Close'})).click();
      await step('it runs the short4 exit and stays mounted and inert while it leaves', async () => {
        await waitFor(() => expect(hold.exits).toHaveLength(1));
        await expect(hold.exits[0]!.duration).toBe(200);
        await expect(canvas.getByText('Conversation archived')).toBeInTheDocument();
        await expect(getComputedStyle(canvas.getByRole('status')).pointerEvents).toBe('none');
      });
    } finally {
      hold.release();
      hold.restore();
    }
    await step('then it is gone, leaving the empty live region', async () => {
      await waitFor(() => expect(canvas.queryByText('Conversation archived')).toBeNull());
      await expect(canvas.getByRole('status')).toBeInTheDocument();
    });
  },
};

/* #232: the close affordance is the Material Symbol `close`, like Banner and Chip, not a typed "×". */
export const CloseIsMaterialSymbol: Story = {
  args: {showClose: true, onDismiss: () => {}},
  play: async ({canvasElement}) => {
    const close = await within(canvasElement).findByRole('button', {name: 'Close'});
    await expect(close.textContent).not.toContain('×');
    await expect(close.textContent).toContain('close');
  },
};

const noop = () => {};
/** Web: the action and the close button show the shared StateLayer: hover 0.08, keyboard focus 0.10 with a ring that reads 3:1, pressed 0.10. */
export const ButtonStateLayers: Story = {
  args: {showClose: true, onDismiss: noop, action: {label: 'Undo', onPress: noop}},
  decorators: [(Story) => <View style={{padding: 24}}><Story /></View>],
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const action = await canvas.findByRole('button', {name: 'Undo'});
    await step('action', () => expectStateLayers(action));
    await step('close', () => expectStateLayers(canvas.getByRole('button', {name: 'Close'})));
  },
};
/** The same checks in dark mode, where the bar is light: the ring is read against the inverse surface. */
export const ButtonStateLayersDark: Story = {...ButtonStateLayers, globals: {mode: 'dark'}};
/** Multiline: the buttons sit on their own row inside the bar's padding. */
export const ButtonStateLayersMultiline: Story = {...ButtonStateLayers, args: {...ButtonStateLayers.args, multiline: true}};

function RoundShape({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  return <ThemeContext.Provider value={{...theme, shape: {...theme.shape, extraSmall: 12}}}>{children}</ThemeContext.Provider>;
}
/** The corners come from the theme's `shape.extraSmall` (12 here), not from the static tokens. */
export const ThemeShape: Story = {
  args: {action: {label: 'Undo', onPress: noop}},
  decorators: [(Story) => <RoundShape><Story /></RoundShape>],
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('button', {name: 'Undo'});
    await expect(getComputedStyle(canvas.getByRole('status').firstElementChild!).borderTopLeftRadius).toBe('12px');
    await expect(getComputedStyle(canvas.getByRole('button', {name: 'Undo'})).borderTopLeftRadius).toBe('12px');
  },
};

function AnnounceDemo() {
  const {colors} = useTheme();
  const [shown, setShown] = React.useState(false);
  const [open, setOpen] = React.useState(true);
  return (
    <View style={{gap: 16}}>
      <Button onPress={() => setShown(true)}>Mount</Button>
      <Button onPress={() => setOpen((o) => !o)}>Toggle</Button>
      {shown ? <Snackbar inline open={open}><Text style={{color: colors.inverseOnSurface}}>Draft {'discarded'}</Text></Snackbar> : null}
    </View>
  );
}
/** iOS has no live regions, so the message is spoken there: when the bar mounts already open, and again each time it opens. Android and the web keep the live region only. */
export const SpokenOnIOS: Story = {
  tags: ['!autodocs'],
  render: () => <AnnounceDemo />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const press = (name: string) => userEvent.click(canvas.getByRole('button', {name}));
    await asIOS(async (said) => {
      await press('Mount');
      await waitFor(() => expect(said).toEqual(['Draft discarded']));
      await press('Toggle');
      await expect(said).toHaveLength(1);
      await press('Toggle');
      await waitFor(() => expect(said).toEqual(['Draft discarded', 'Draft discarded']));
    });
  },
};

function MountsOpen() {
  const [shown, setShown] = React.useState(false);
  return (
    <View style={{gap: 16}}>
      <Button onPress={() => setShown(true)}>Mount</Button>
      {shown ? <Snackbar inline>Draft discarded</Snackbar> : null}
    </View>
  );
}
/** A bar mounted already open brings up its live region empty and fills it a frame later, so the message is a change screen readers can announce. */
export const MountedOpenFillsTheRegion: Story = {
  tags: ['!autodocs'],
  render: () => <MountsOpen />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    let atFirstFrame: string | null = null;
    let first: Element | null = null;
    const watch = new MutationObserver(() => {
      const region = canvasElement.querySelector('[role="status"]');
      if (!region) return;
      watch.disconnect();
      first = region;
      requestAnimationFrame(() => { atFirstFrame = region.textContent; });
    });
    watch.observe(canvasElement, {childList: true, subtree: true});
    await userEvent.click(canvas.getByRole('button', {name: 'Mount'}));
    await waitFor(() => expect(atFirstFrame).toBe(''));
    await waitFor(() => expect(canvas.getByRole('status').textContent).toBe('Draft discarded'));
    await expect(canvas.getByRole('status')).toBe(first);
  },
};

/** A hidden tab runs no animation frame until it is shown; a timer fills the region then, so the bar is not left empty. */
export const MountedOpenInAHiddenTab: Story = {
  tags: ['!autodocs'],
  render: () => <MountsOpen />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const frames = spyOn(window, 'requestAnimationFrame').mockImplementation(() => 0);
    try {
      await userEvent.click(canvas.getByRole('button', {name: 'Mount'}));
      await waitFor(() => expect(canvas.getByRole('status').textContent).toBe('Draft discarded'));
    } finally {
      frames.mockRestore();
    }
  },
};

function RichAnnounce() {
  const {colors} = useTheme();
  const [shown, setShown] = React.useState(false);
  return (
    <View style={{gap: 16}}>
      <Button onPress={() => setShown(true)}>Mount</Button>
      {shown ? (
        <Snackbar inline announcement="Draft discarded">
          <View><Text style={{color: colors.inverseOnSurface}}>Draft discarded</Text></View>
        </Snackbar>
      ) : null}
    </View>
  );
}
/** `announcement` is what iOS speaks when the children hold an element whose text the bar cannot know. */
export const SpokenOnIOSFromAnnouncement: Story = {
  tags: ['!autodocs'],
  render: () => <RichAnnounce />,
  play: async ({canvasElement}) => {
    await asIOS(async (said) => {
      await userEvent.click(within(canvasElement).getByRole('button', {name: 'Mount'}));
      await waitFor(() => expect(said).toEqual(['Draft discarded']));
    });
  },
};

const LONG_ACTION = 'Notification-and-reminder-settings';
const LONG_WORD = 'quarterly_report_final_version_2.pdf';
/** A long action label or message in a narrow bar wraps, so the action and the close button stay whole inside the bar, which clips its overflow on the web. */
export const LongActionStaysInside: Story = {
  render: () => (
    <View style={{width: 296, gap: 16}}>
      <Snackbar inline showClose onDismiss={noop} action={{label: LONG_ACTION, onPress: noop}}>Draft saved</Snackbar>
      <Snackbar inline multiline showClose onDismiss={noop} action={{label: LONG_ACTION + ' ' + LONG_ACTION, onPress: noop}}>Draft saved</Snackbar>
      <Snackbar inline showClose onDismiss={noop} action={{label: LONG_ACTION, onPress: noop}}>{LONG_WORD}</Snackbar>
    </View>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(within(canvasElement).getAllByText('Draft saved')).toHaveLength(2));
    const bars = within(canvasElement).getAllByRole('status').map((s) => s.firstElementChild as HTMLElement);
    for (const bar of bars) {
      const b = bar.getBoundingClientRect();
      for (const button of within(bar).getAllByRole('button')) {
        const r = button.getBoundingClientRect();
        await expect(r.right).toBeLessThanOrEqual(b.right + 0.5);
        await expect(r.left).toBeGreaterThanOrEqual(b.left - 0.5);
      }
      const message = bar.firstElementChild!.getBoundingClientRect();
      await expect(message.width).toBeGreaterThan(60);
      await expect(b.height).toBeLessThan(240);
    }
  },
};
