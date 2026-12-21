import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {View, Pressable, Animated} from '../../rn';
import {ThemedText} from '../collections/StoryText';
import {useTheme, ThemeContext, type Theme} from '../../theme/ThemeContext';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {expectSurfaceFocusRing} from '../../testing/expectSurfaceFocusRing';
import {Button} from '../buttons/Button';
import {BottomSheet} from './BottomSheet';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectStateLayers, expectOutlineKept} from '../../testing/expectStateLayer';
import {holdExit} from '../../testing/holdExit';
import {expectModalKeyboard} from '../../testing/expectModalKeyboard';

/** The sheet is absolutely positioned, so the stage gives it a bounded frame. */
const Stage = ({children}: {children: React.ReactNode}) => (
  <View style={{height: 480, position: 'relative', overflow: 'hidden'}}>{children}</View>
);

const meta = {
  title: 'Sheets/BottomSheet',
  tags: ['autodocs'],
  component: BottomSheet,
  args: {open: false, variant: 'modal'},
  argTypes: {
    variant: {control: 'select', options: ['standard', 'modal']},
    open: {control: 'boolean'},
    height: {control: 'number'},
  },
} satisfies Meta<typeof BottomSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

const Content = () => <ThemedText>Choose how you want to share this album.</ThemedText>;

function Demo(args: React.ComponentProps<typeof BottomSheet>) {
  const [open, setOpen] = React.useState(false);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Share album</Button>
      <BottomSheet {...args} open={open} onDismiss={() => setOpen(false)}>
        <Content />
      </BottomSheet>
    </Stage>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const Modal: Story = {render: (args) => <Demo {...args} />};
export const Standard: Story = {args: {variant: 'standard'}, render: (args) => <Demo {...args} />};
export const WithHandleAndHeader: Story = {
  args: {onHeightChange: () => {}, header: 'Share album'},
  render: (args) => <Demo {...args} />,
};
export const OpenInline: Story = {
  args: {open: true, variant: 'standard'},
  render: (args) => (
    <Stage>
      <BottomSheet {...args}>
        <Content />
      </BottomSheet>
    </Stage>
  ),
};
export const TallContent: Story = {
  args: {open: true, header: 'Share this album with people you choose', height: 900},
  render: (args) => (
    <Stage>
      <BottomSheet {...args}>
        {Array.from({length: 14}, (_, i) => <ThemedText key={i}>Contact {i + 1} can view and comment on this album.</ThemedText>)}
      </BottomSheet>
    </Stage>
  ),
};

/** The accessible name of the drag handle can be replaced. */
export const HandleLabelOverride: Story = {
  args: {open: true, onHeightChange: () => {}, handleLabel: 'Resize sheet', accessibilityLabel: 'Sheet'},
  play: async () => {
    await expect(await within(document.body).findByLabelText('Resize sheet')).toHaveAttribute('aria-expanded');
  },
};

/** The drag handle is a 4dp bar inside a 48dp button: the M3 minimum target. */
export const HandleTarget: Story = {
  args: {open: true, onHeightChange: () => {}, accessibilityLabel: 'Sheet'},
  play: async () => {
    expectHitTarget(await within(document.body).findByLabelText('Adjust sheet height'), {height: 48, width: 48});
  },
};

function ExitDemo({args}: {args: React.ComponentProps<typeof BottomSheet>}) {
  const [open, setOpen] = React.useState(false);
  const [calls, setCalls] = React.useState(0);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Share album</Button>
      <ThemedText>{'dismiss calls: ' + calls}</ThemedText>
      <BottomSheet {...args} open={open} onDismiss={() => { setCalls((c) => c + 1); setOpen(false); }}>
        <ThemedText>Content</ThemedText>
      </BottomSheet>
    </Stage>
  );
}
/** While it leaves, the surface is hidden from assistive tech and not modal, and the scrim takes no second press. */
export const ExitIsInert: Story = {
  args: {variant: 'modal'},
  render: (args) => <ExitDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Share album'}));
    const surface = await canvas.findByRole('dialog');
    const scrim = (surface.previousElementSibling as HTMLElement).getBoundingClientRect(); // the fade wrapper fills the scrim
    const x = scrim.right - 6, y = scrim.top + 6;
    const first = document.elementFromPoint(x, y) as HTMLElement;
    first.click(); // scrim press: dismisses, the 200ms exit starts
    await step('the exiting surface is aria-hidden', async () => {
      await waitFor(() => expect(surface.closest('[aria-hidden="true"]')).not.toBeNull());
      await expect(canvasElement.querySelector('[aria-modal="true"]')).toBeNull();
    });
    await step('a second press lands on nothing, so onDismiss ran once', async () => {
      const second = document.elementFromPoint(x, y) as HTMLElement | null;
      if (second && first.contains(second)) second.click();
      await expect(canvas.getByText('dismiss calls: 1')).toBeInTheDocument();
    });
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
  },
};

/** Focus goes back to the control that opened the sheet, and is not lost to the page body while it leaves. */
export const ExitReturnsFocus: Story = {
  args: {variant: 'modal', accessibilityLabel: 'Sheet'},
  render: (args) => <ExitDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Share album'});
    const openFromKeyboard = async () => {
      trigger.focus();
      await userEvent.keyboard('{Enter}');
      await canvas.findByRole('dialog');
    };
    await step('Escape returns focus to the trigger', async () => {
      await openFromKeyboard();
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(trigger).toHaveFocus());
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
      await expect(trigger).toHaveFocus();
    });
    await step('open, close, open again mid-exit keeps a working sheet', async () => {
      await openFromKeyboard();
      await userEvent.keyboard('{Escape}');
      trigger.click();
      await canvas.findByRole('dialog');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
      await expect(trigger).toHaveFocus();
    });
  },
};

/** The handle is a real 48dp row inside the sheet: content starts directly below it and the bar is centred in it. */
export const HandleRowLayout: Story = {
  args: {open: true, onHeightChange: () => {}, header: 'Layout probe'},
  play: async () => {
    const body = within(document.body);
    const handle = await body.findByLabelText('Adjust sheet height');
    const title = await body.findByText('Layout probe');
    const surface = handle.closest('[role="dialog"]') as Element;
    const h = handle.getBoundingClientRect();
    expect(Math.round(h.height)).toBe(48);
    expect(Math.round(h.top - surface.getBoundingClientRect().top)).toBe(0);
    expect(Math.round(title.getBoundingClientRect().top - h.bottom)).toBe(0);
    const bar = handle.firstElementChild as Element;
    const b = bar.getBoundingClientRect();
    expect(Math.abs((b.top + b.bottom) / 2 - (h.top + h.bottom) / 2)).toBeLessThanOrEqual(1);
    expectHitTarget(handle, {height: 48, width: 48});
  },
};

/** The 48dp handle row sits in the flow above the content, so it never covers it: the top 20dp of a 40dp first button still answers the button. */
export const HandleDoesNotCoverContent: Story = {
  args: {open: true, variant: 'standard', onHeightChange: () => {}},
  render: (args) => (
    <Stage>
      <BottomSheet {...args}>
        <Pressable accessibilityRole="button" accessibilityLabel="First action" style={{height: 40, justifyContent: 'center'}}>
          <ThemedText>First action</ThemedText>
        </Pressable>
      </BottomSheet>
    </Stage>
  ),
  play: async () => {
    const body = within(document.body);
    const handle = await body.findByLabelText('Adjust sheet height');
    const first = await body.findByLabelText('First action');
    const r = first.getBoundingClientRect();
    for (const dy of [2, 10, 18]) {
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + dy);
      expect(first.contains(hit), `${dy}dp below the button top answers ${hit?.tagName}`).toBe(true);
    }
    expect(handle.contains(document.elementFromPoint(r.left + r.width / 2, r.top + 2))).toBe(false);
    expectHitTarget(handle, {height: 48, width: 48});
  },
};

/** The scrim above a modal sheet still dismisses: the handle's target is inside the sheet, not reaching over the scrim. */
export const ScrimAboveSheetDismisses: Story = {
  args: {open: true, variant: 'modal', onHeightChange: fn(), onDismiss: fn(), header: 'Scrim probe'},
  render: (args) => (<Stage><BottomSheet {...args}><Content /></BottomSheet></Stage>),
  play: async ({args}) => {
    const body = within(document.body);
    const surface = (await body.findByText('Scrim probe')).closest('[role="dialog"]') as Element;
    const r = surface.getBoundingClientRect();
    let calls = 0;
    for (const x of [r.left + 4, r.left + r.width / 2, r.right - 4]) {
      for (const dy of [2, 10, 18]) {
        const hit = document.elementFromPoint(x, r.top - dy) as Element;
        await userEvent.click(hit);
        calls += 1;
        await waitFor(() => expect(args.onDismiss).toHaveBeenCalledTimes(calls));
      }
    }
    expect(args.onHeightChange).not.toHaveBeenCalled();
  },
};

/** Web: a control inside an open sheet is reached by Tab and keeps a visible focus indicator (the stage clips, so the ring is inset and the outline stays). */
export const ControlInSheetFocusRing: Story = {
  args: {open: true, variant: 'standard'},
  render: (args) => (
    <Stage>
      <BottomSheet {...args}>
        <Button onPress={() => {}}>Copy link</Button>
      </BottomSheet>
    </Stage>
  ),
  play: async ({canvasElement}) => {
    const host = await within(canvasElement).findByRole('button', {name: 'Copy link'});
    await expectStateLayers(host);
    await expectOutlineKept(host);
  },
};

function KeyboardDemo({args}: {args: React.ComponentProps<typeof BottomSheet>}) {
  const [open, setOpen] = React.useState(false);
  const [calls, setCalls] = React.useState(0);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Share album</Button>
      <Button variant="text" onPress={() => {}}>Behind the sheet</Button>
      <ThemedText>{'dismiss calls: ' + calls}</ThemedText>
      <BottomSheet {...args} open={open} onDismiss={() => { setCalls((c) => c + 1); setOpen(false); }}>
        <ThemedText>Pick where to send the link.</ThemedText>
        <Button variant="text" onPress={() => {}}>Copy link</Button>
        <Button variant="text" onPress={() => {}}>Send by email</Button>
      </BottomSheet>
    </Stage>
  );
}

/** The modal keyboard contract (#227): reached by Tab, focus moves in, stays in (also after a click on its text), Escape closes once, focus returns. */
export const KeyboardFocusContract: Story = {
  args: {variant: 'modal', header: 'Send to', onHeightChange: () => {}},
  /* The demo owns open and onDismiss, and the contract is the modal one: those controls would change nothing or break it. */
  parameters: {controls: {exclude: ['open', 'onDismiss', 'variant']}},
  render: (args) => <KeyboardDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await expectModalKeyboard({
      trigger: await canvas.findByRole('button', {name: 'Share album'}),
      findSurface: () => canvas.findByRole('dialog'),
      innerText: () => canvas.getByText('Pick where to send the link.'),
      dismissCalls: () => Number(/\d+/.exec(canvas.getByText(/^dismiss calls:/).textContent ?? '')![0]),
      step,
    });
  },
};

/** A text header is announced as a heading, so a screen reader can jump to it. */
export const HeaderIsHeading: Story = {
  args: {open: true, header: 'Share album'},
  render: (args) => (<Stage><BottomSheet {...args}><Content /></BottomSheet></Stage>),
  play: async () => {
    await expect(await within(document.body).findByRole('heading', {name: 'Share album', level: 2})).toBeInTheDocument();
  },
};

/** Android's hardware back dismisses a modal sheet, once. */
export const HardwareBackDismisses: Story = {
  args: {variant: 'modal', accessibilityLabel: 'Sheet'},
  parameters: {controls: {exclude: ['open', 'onDismiss', 'variant']}},
  beforeEach: withHardwareBack,
  render: (args) => <ExitDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Share album'}));
    await canvas.findByRole('dialog');
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(canvas.getByText('dismiss calls: 1')).toBeInTheDocument();
    await expect(pressHardwareBack()).toBe(false);
  },
};

/** #338: a sheet without controls, opened from the keyboard, takes focus itself and draws the theme's focus ring. */
export const NoControlsFocusRing: Story = {
  args: {variant: 'modal', accessibilityLabel: 'Sheet'},
  parameters: {controls: {exclude: ['open', 'onDismiss', 'variant']}},
  render: (args) => <ExitDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', {name: 'Share album'})).focus();
    await userEvent.keyboard('{Enter}');
    await expectSurfaceFocusRing(await canvas.findByRole('dialog'));
  },
};

/** The drag handle shows the shared state layer and focus ring on a pill around the bar, not on the whole row. */
export const HandleStateLayers: Story = {
  args: {open: true, variant: 'modal', onHeightChange: () => {}, header: 'Share album'},
  render: (args) => <Stage><BottomSheet {...args}><Content /></BottomSheet></Stage>,
  play: async ({canvasElement}) => {
    const handle = await within(canvasElement).findByRole('button', {name: 'Adjust sheet height'});
    (document.activeElement as HTMLElement | null)?.blur(); // the modal focused it on open
    await expectStateLayers(handle, {radius: 12});
  },
};

/** The corner radius comes from the theme: a provider with its own `shape` changes it. */
export const CornerFromTheme: Story = {
  args: {open: true, variant: 'modal', header: 'Share album'},
  render: (args) => {
    const theme = useTheme();
    return (
      <ThemeContext.Provider value={{...theme, shape: {...theme.shape, extraLarge: 12}} as unknown as Theme}>
        <Stage><BottomSheet {...args}><Content /></BottomSheet></Stage>
      </ThemeContext.Provider>
    );
  },
  play: async ({canvasElement}) => {
    const surface = await within(canvasElement).findByRole('dialog');
    await expect(getComputedStyle(surface).borderTopLeftRadius).toBe('12px');
  },
};

/** A standard sheet that is leaving takes no press either: its action cannot run twice during the exit. */
function StandardExitDemo() {
  const [open, setOpen] = React.useState(true);
  const [calls, setCalls] = React.useState(0);
  return (
    <Stage>
      <ThemedText>{'action calls: ' + calls}</ThemedText>
      <BottomSheet variant="standard" open={open}>
        <Button onPress={() => { setCalls((c) => c + 1); setOpen(false); }}>Apply</Button>
      </BottomSheet>
    </Stage>
  );
}
export const StandardExitIsInert: Story = {
  parameters: {controls: {disable: true}},
  render: () => <StandardExitDemo />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const action = await canvas.findByRole('button', {name: 'Apply'});
    const hit = () => { // where it is now: the leaving sheet is parked half way out
      const r = action.getBoundingClientRect();
      return document.elementFromPoint(r.left + 8, r.top + r.height / 2);
    };
    await expect(action.contains(hit())).toBe(true);
    const hold = holdExit(Animated);
    try {
      action.click();
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await expect(action).toBeInTheDocument();
      await expect(action.contains(hit())).toBe(false);
      hold.release();
      await waitFor(() => expect(canvas.queryByRole('button', {name: 'Apply'})).toBeNull());
    } finally {
      hold.restore();
    }
  },
};
