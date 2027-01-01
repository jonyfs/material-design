import React from 'react';
import {View, useWindowDimensions} from 'react-native';
import {Animated} from '../../rn';
import {holdExit} from '../../testing/holdExit';
import {expectModalKeyboard} from '../../testing/expectModalKeyboard';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {useTheme, ThemeContext, FALLBACK_THEME, type Theme} from '../../theme/ThemeContext';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {expectSurfaceFocusRing, surfaceRing} from '../../testing/expectSurfaceFocusRing';
import {accessibilityEscape} from '../../testing/accessibilityEscape';
import {Button} from '../buttons/Button';
import {TextField} from '../forms/TextField';
import {Dialog} from './Dialog';
import {ThemedText, Rtl, LONG} from './StoryText';
import {expect, userEvent, waitFor, within} from 'storybook/test';

const meta = {
  title: 'Collections/Dialog',
  tags: ['autodocs'],
  component: Dialog,
  args: {headline: 'Discard draft?', variant: 'basic', stackedActions: false},
  argTypes: {
    variant: {control: 'select', options: ['basic', 'fullscreen']},
    /* The top bar of a full-screen dialog has one action row and no room to stack it. */
    stackedActions: {control: 'boolean', if: {arg: 'variant', neq: 'fullscreen'}},
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Stage tall enough to hold the open dialog (its cap is a share of the window), so nothing clips above the viewport. */
function Stage({children, autoHeight}: {children: React.ReactNode; autoHeight?: boolean}) {
  const {height} = useWindowDimensions();
  return <View style={{position: 'relative', minHeight: autoHeight ? undefined : height, paddingVertical: autoHeight ? 120 : 0}}>{children}</View>;
}

function Demo({initialOpen = false, autoHeight = false, ...props}: React.ComponentProps<typeof Dialog> & {initialOpen?: boolean; autoHeight?: boolean}) {
  const [open, setOpen] = React.useState(initialOpen);
  const close = () => setOpen(false);
  return (
    <Stage autoHeight={autoHeight}>
      <Button onPress={() => setOpen(true)}>Open dialog</Button>
      <Dialog
        {...props}
        open={open}
        onDismiss={close}
        actions={props.actions ?? <><Button variant="text" onPress={close}>Keep editing</Button><Button variant="text" onPress={close}>Discard draft</Button></>}>
        <ThemedText>{props.children ?? 'Your unsaved changes will be lost.'}</ThemedText>
      </Dialog>
    </Stage>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
/**
 * react-native-web 0.21 does not map `accessibilityViewIsModal` or `accessibilityElementsHidden`, so the
 * surface writes `aria-modal` and the unnamed scrim writes `aria-hidden` itself. The play test reads the DOM.
 */
export const OpenModalAria: Story = {
  render: (args) => (
    <Stage>
      <Dialog {...args} open actions={<Button variant="text">Keep editing</Button>}>You can keep editing instead.</Dialog>
    </Stage>
  ),
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const surface = canvas.getByRole('dialog', {name: 'Discard draft?'});
    await step('the surface is modal and described by its text body', async () => {
      await expect(surface).toHaveAttribute('aria-modal', 'true');
      await expect(canvasElement.querySelector('#' + surface.getAttribute('aria-describedby'))?.textContent).toBe('You can keep editing instead.');
    });
    await step('the unnamed scrim is hidden from assistive technology', async () => {
      const fade = surface.previousElementSibling as HTMLElement; // the fade wrapper holds exactly the scrim
      await expect(fade.children).toHaveLength(1);
      const scrim = fade.firstElementChild as HTMLElement;
      await expect(scrim).toHaveAttribute('aria-hidden', 'true');
      await expect(scrim).not.toHaveAttribute('role', 'button');
    });
  },
};
/** Leaving takes the exit duration token (short4, 200ms): the dialog fades out instead of vanishing. */
export const ExitMotion: Story = {
  render: (args) => <Demo {...args} initialOpen />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', {name: 'Keep editing'})).click(); // synchronous: no user-event delay eats the 200ms exit
    await expect(canvasElement.querySelector('[aria-modal]')).not.toBeNull(); // still mounted while it leaves
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
};
/**
 * While it leaves, the dialog is inert: hidden from assistive tech, no longer modal, and a second click
 * on an action lands on nothing, so the handler runs once.
 */
function InertDemo({args}: {args: React.ComponentProps<typeof Dialog>}) {
  const [open, setOpen] = React.useState(false);
  const [count, setCount] = React.useState(0);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Open dialog</Button>
      <ThemedText>{'handler calls: ' + count}</ThemedText>
      <Dialog {...args} open={open} onDismiss={() => setOpen(false)}
        actions={<Button variant="text" onPress={() => { setCount((c) => c + 1); setOpen(false); }}>Discard draft</Button>}>
        Your unsaved changes will be lost.
      </Dialog>
    </Stage>
  );
}
export const ExitIsInert: Story = {
  render: (args) => <InertDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open dialog'});
    trigger.focus(); // a keyboard user opens it from the trigger
    await userEvent.keyboard('{Enter}');
    const action = await canvas.findByRole('button', {name: 'Discard draft'});
    const surface = canvas.getByRole('dialog');
    const rect = action.getBoundingClientRect();
    action.click(); // first click closes; the 200ms exit starts
    await step('the exiting surface is aria-hidden and no longer modal', async () => {
      await waitFor(() => expect(surface.closest('[aria-hidden="true"]')).not.toBeNull());
      await expect(canvasElement.querySelector('[aria-modal="true"]')).toBeNull();
    });
    await step('a second click lands on nothing, so the handler ran once', async () => {
      const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) as HTMLElement | null;
      if (hit && action.contains(hit)) hit.click();
      await expect(canvas.getByText('handler calls: 1')).toBeInTheDocument();
    });
    await waitFor(() => expect(canvasElement.querySelector('[aria-hidden="true"][role="dialog"]')).toBeNull());
  },
};
/** Reduced motion: the dialog fades out in place, without the drop, and then leaves the tree. */
export const ExitMotionReduced: Story = {
  globals: {motion: 'reduced'},
  render: (args) => <Demo {...args} initialOpen />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Keep editing'}));
    await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
  },
};
/** An open dialog in a container that is only as tall as its trigger: the surface must keep its content height. */
export const InAutoHeightContainer: Story = {render: (args) => <Demo {...args} initialOpen autoHeight />};
export const StackedActions: Story = {args: {stackedActions: true}, render: (args) => <Demo {...args} />};
export const LongContent: Story = {
  args: {headline: 'Discard this draft and all of its attached comments?', children: [LONG, LONG, LONG, LONG, LONG, LONG, LONG].join(' ')},
  render: (args) => <Demo {...args} />,
};
/** `bodyLabel` names the scrollable body, in place of the headline fallback. */
export const CustomBodyLabel: Story = {
  args: {headline: 'Discard this draft?', bodyLabel: 'Draft details', children: [LONG, LONG, LONG, LONG, LONG, LONG, LONG].join(' ')},
  render: (args) => <Demo {...args} initialOpen />,
};
/**
 * A destructive confirmation: `role="alertdialog"`, a named dismiss for assistive technology, and
 * initial focus on the safest action ("Keep editing"), not on the destructive one.
 */
export const Destructive: Story = {
  args: {headline: 'Delete this draft?', role: 'alertdialog', dismissLabel: 'Dismiss dialog'},
  render: (args) => {
    const safest = React.useRef<any>(null);
    return (
      <Demo {...args} initialOpen initialFocusRef={safest}
        actions={<><Button ref={safest} variant="text">Keep editing</Button><Button variant="text">Delete draft</Button></>}>
        This cannot be undone.
      </Demo>
    );
  },
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await step('the surface is an alertdialog, labelled by its headline', async () => {
      const d = canvas.getByRole('alertdialog', {name: 'Delete this draft?'});
      await expect(d).toHaveAttribute('aria-modal', 'true');
    });
    await step('the surface is described by its body', async () => {
      const d = canvas.getByRole('alertdialog');
      const body = canvasElement.querySelector('#' + d.getAttribute('aria-describedby'));
      await expect(body?.textContent).toBe('This cannot be undone.');
    });
    await step('focus starts on the safest action', async () => {
      await expect(canvas.getByRole('button', {name: 'Keep editing'})).toHaveFocus();
    });
    await step('the scrim is a named dismiss button', async () => {
      await expect(canvas.getByRole('button', {name: 'Dismiss dialog'})).toBeInTheDocument();
    });
  },
};
export const LongActionLabels: Story = {
  args: {
    actions: <><Button variant="text">Keep editing this draft</Button><Button variant="text">Discard draft and comments</Button></>,
  },
  render: (args) => <Demo {...args} />,
};
export const RightToLeft: Story = {render: (args) => <Rtl><Demo {...args} /></Rtl>};

/** Focus goes back to the control that opened the dialog, whichever way it closes, and is not lost to the page body while it leaves. */
export const ExitReturnsFocus: Story = {
  render: (args) => <InertDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open dialog'});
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
    await step('an action returns focus to the trigger', async () => {
      await openFromKeyboard();
      (await canvas.findByRole('button', {name: 'Discard draft'})).click();
      await waitFor(() => expect(trigger).toHaveFocus());
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
      await expect(trigger).toHaveFocus();
    });
    await step('open, close, open again mid-exit keeps a working dialog', async () => {
      await openFromKeyboard();
      await userEvent.keyboard('{Escape}');
      trigger.click();
      await expect(await canvas.findByRole('dialog')).toHaveAttribute('aria-modal', 'true');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
      await expect(trigger).toHaveFocus();
    });
  },
};

/** A trigger, a second control outside the dialog, and a hand-back count the stories can read. */
function HandBackDemo({args, removeTrigger = false}: {args: React.ComponentProps<typeof Dialog>; removeTrigger?: boolean}) {
  const [open, setOpen] = React.useState(false);
  const [gone, setGone] = React.useState(false);
  return (
    <Stage>
      {gone ? null : <Button onPress={() => setOpen(true)}>Open dialog</Button>}
      <Button variant="outlined">Other control</Button>
      <Dialog {...args} open={open} onDismiss={() => { setOpen(false); if (removeTrigger) setGone(true); }}
        actions={<Button variant="text" onPress={() => { setOpen(false); if (removeTrigger) setGone(true); }}>Discard draft</Button>}>
        Your unsaved changes will be lost.
      </Dialog>
    </Stage>
  );
}

/**
 * The hand-back is deterministic: focus returns to the trigger when the dialog closes, once after the close
 * commit and once when the exiting surface unmounts, with no timer. Under Vitest `Animated` jumps to the
 * end, so each step holds the exit half way (see `holdExit`), pokes focus while the surface is leaving,
 * then lets it finish and reads where focus ended up.
 */
export const FocusHandBack: Story = {
  render: (args) => <HandBackDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open dialog'});
    const leaveAnd = async (duringExit: () => void | Promise<void>, close: () => Promise<unknown> = () => userEvent.keyboard('{Escape}')) => {
      const hold = holdExit(Animated);
      try {
        trigger.focus();
        await userEvent.keyboard('{Enter}');
        await canvas.findByRole('dialog');
        await close();
        await waitFor(() => expect(hold.exits).toHaveLength(1));
        await expect(canvas.getByRole('dialog', {hidden: true})).toBeInTheDocument(); // still leaving
        await duringExit();
      } finally {
        hold.release();
        hold.restore();
      }
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    };
    await step('focus that lands back inside the leaving surface is handed to the trigger when it unmounts', async () => {
      await leaveAnd(() => canvas.getByRole('button', {name: 'Discard draft', hidden: true}).focus());
      await expect(trigger).toHaveFocus();
    });
    await step('a press on the scrim closes the dialog, and focus does not stay on the scrim or fall to the page', async () => {
      await leaveAnd(() => {}, async () => {
        const scrim = canvas.getByRole('dialog').previousElementSibling!.firstElementChild as HTMLElement;
        await userEvent.click(scrim);
        scrim.focus(); // a browser's own press focuses it, and React puts focus back there after the closing commit
      });
      await expect(trigger).toHaveFocus();
    });
    await step('a control the user focuses during the exit keeps focus', async () => {
      const other = canvas.getByRole('button', {name: 'Other control'});
      await leaveAnd(() => other.focus());
      await expect(other).toHaveFocus();
    });
    await step('a blur to the body during the exit is handed back when the surface unmounts', async () => {
      /* Between the blur and the unmount nobody owns focus (the body keeps it by design: the only hand-back
         points are the close commit and the unmount). The unmount then finds focus lost and returns it. This
         is the "blur on body 20 ms into the exit" probe of the old polling hook, which was not pulled back. */
      await leaveAnd(() => {
        (document.activeElement as HTMLElement | null)?.blur();
      });
      await expect(trigger).toHaveFocus();
    });
  },
};

/** The trigger disappears when the dialog closes: nothing to hand focus to, and nothing throws. */
export const FocusHandBackTriggerRemoved: Story = {
  render: (args) => <HandBackDemo args={args} removeTrigger />,
  play: async ({canvasElement}) => {
    const errors: unknown[] = [];
    const onError = (e: ErrorEvent) => errors.push(e.error);
    window.addEventListener('error', onError);
    try {
      const canvas = within(canvasElement);
      const trigger = await canvas.findByRole('button', {name: 'Open dialog'});
      trigger.focus();
      await userEvent.keyboard('{Enter}');
      await canvas.findByRole('dialog');
      /* `focus()` on a detached node does nothing anyone can see, so count the calls. */
      let handedBack = 0;
      trigger.focus = () => { handedBack += 1; };
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
      await expect(canvas.queryByRole('button', {name: 'Open dialog'})).toBeNull();
      await expect(errors).toEqual([]);
      await expect(handedBack).toBe(0);
    } finally {
      window.removeEventListener('error', onError);
    }
  },
};

function NestedDemo({args}: {args: React.ComponentProps<typeof Dialog>}) {
  const [outer, setOuter] = React.useState(false);
  const [inner, setInner] = React.useState(false);
  return (
    <Stage>
      <Button onPress={() => setOuter(true)}>Open outer</Button>
      <Dialog {...args} headline="Outer" open={outer} onDismiss={() => setOuter(false)}
        actions={<Button variant="text" onPress={() => setInner(true)}>Open inner</Button>}>
        Outer body
      </Dialog>
      <Dialog {...args} headline="Inner" open={inner} onDismiss={() => setInner(false)}
        actions={<Button variant="text" onPress={() => setInner(false)}>Close inner</Button>}>
        Inner body
      </Dialog>
    </Stage>
  );
}

/** Closing a dialog opened from another dialog returns focus to the control in the outer one. */
export const FocusHandBackNested: Story = {
  render: (args) => <NestedDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const outerTrigger = await canvas.findByRole('button', {name: 'Open outer'});
    outerTrigger.focus();
    await userEvent.keyboard('{Enter}');
    const openInner = await canvas.findByRole('button', {name: 'Open inner'});
    openInner.focus();
    await userEvent.keyboard('{Enter}');
    await canvas.findByRole('dialog', {name: 'Inner'});
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('dialog', {name: 'Inner', hidden: true})).toBeNull());
    await expect(openInner).toHaveFocus();
    await expect(canvas.getByRole('dialog', {name: 'Outer'})).toHaveAttribute('aria-modal', 'true');
  },
};

/** React.StrictMode runs every effect twice in development: the hand-back must still return focus once, to the trigger. */
export const FocusHandBackStrictMode: Story = {
  render: (args) => <React.StrictMode><HandBackDemo args={args} /></React.StrictMode>,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open dialog'});
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    await canvas.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(trigger).toHaveFocus();
  },
};

function KeyboardDemo({args}: {args: React.ComponentProps<typeof Dialog>}) {
  const [open, setOpen] = React.useState(false);
  const [calls, setCalls] = React.useState(0);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Open dialog</Button>
      <Button variant="text" onPress={() => {}}>Behind the dialog</Button>
      <ThemedText>{'dismiss calls: ' + calls}</ThemedText>
      <Dialog {...args} open={open} onDismiss={() => { setCalls((c) => c + 1); setOpen(false); }}
        actions={<><Button variant="text" onPress={() => setOpen(false)}>Keep editing</Button><Button variant="text" onPress={() => setOpen(false)}>Discard draft</Button></>}>
        <ThemedText>Your unsaved changes will be lost.</ThemedText>
      </Dialog>
    </Stage>
  );
}

/** The modal keyboard contract (#227): reached by Tab, focus moves in, stays in (also after a click on its text), Escape closes once, focus returns. */
export const KeyboardFocusContract: Story = {
  render: (args) => <KeyboardDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await expectModalKeyboard({
      trigger: await canvas.findByRole('button', {name: 'Open dialog'}),
      findSurface: async () => (await canvas.findByText('Your unsaved changes will be lost.')).closest('[aria-modal="true"]') as HTMLElement,
      innerText: () => canvas.getByText('Your unsaved changes will be lost.'),
      dismissCalls: () => Number(/\d+/.exec(canvas.getByText(/^dismiss calls:/).textContent ?? '')![0]),
      step,
    });
  },
};

/**
 * #338: the trap makes the surface a programmatic focus target with `tabindex="-1"` while it is modal. That is the
 * hook's own attribute, so it goes when the dialog stops being modal: half way through the exit the surface is still
 * mounted and carries no tabindex.
 */
export const ExitDropsTrapTabIndex: Story = {
  parameters: {controls: {exclude: ['open', 'onDismiss', 'actions']}},
  render: (args) => <InertDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const hold = holdExit(Animated);
    try {
      const trigger = await canvas.findByRole('button', {name: 'Open dialog'});
      trigger.focus();
      await userEvent.keyboard('{Enter}');
      const surface = await canvas.findByRole('dialog');
      await expect(surface).toHaveAttribute('tabindex', '-1');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(hold.exits.length).toBeGreaterThan(0));
      await expect(surface.isConnected).toBe(true);
      await expect(surface).not.toHaveAttribute('tabindex');
      await expect(trigger).toHaveFocus();
    } finally {
      hold.release();
      hold.restore();
    }
  },
};

/** A dialog rendered inside another dialog's content, not portaled: both traps see the same key events. */
function InlineNestedDemo({args}: {args: React.ComponentProps<typeof Dialog>}) {
  const [inner, setInner] = React.useState(false);
  return (
    <Stage>
      <Dialog {...args} headline="Outer" open onDismiss={() => {}}
        actions={<Button variant="text" onPress={() => setInner(true)}>Open inner</Button>}>
        <ThemedText>Outer body</ThemedText>
        <Dialog {...args} headline="Inner" open={inner} onDismiss={() => setInner(false)}
          actions={<Button variant="text" onPress={() => setInner(false)}>Close inner</Button>}>
          <ThemedText>Inner body</ThemedText>
        </Dialog>
      </Dialog>
    </Stage>
  );
}

/**
 * #338: with the inner dialog inside the outer one's DOM, a Tab the inner trap already handled bubbles to the outer
 * trap. Its only control is also the outer's first, so without a check of `defaultPrevented` the outer one sends
 * Shift+Tab out of the inner dialog to its own last control.
 */
export const NestedInlineTrapKeepsInner: Story = {
  /* The demo owns both dialogs' open state, headlines and dismiss handlers: those controls would change nothing. */
  parameters: {controls: {exclude: ['open', 'onDismiss', 'headline', 'actions']}},
  render: (args) => <InlineNestedDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', {name: 'Open inner'})).focus();
    await userEvent.keyboard('{Enter}');
    const inner = await canvas.findByRole('dialog', {name: 'Inner'});
    const close = within(inner).getByRole('button', {name: 'Close inner'});
    await waitFor(() => expect(close).toHaveFocus());
    for (const keys of ['{Shift>}{Tab}{/Shift}', '{Tab}', '{Shift>}{Tab}{/Shift}']) {
      await userEvent.keyboard(keys);
      await expect(inner.contains(document.activeElement), `${keys} left the inner dialog for ${document.activeElement?.outerHTML.slice(0, 80)}`).toBe(true);
    }
  },
};

/** Android's hardware back dismisses the dialog, once; with the dialog gone the press is left to the app. */
export const HardwareBackDismisses: Story = {
  parameters: {controls: {exclude: ['open', 'onDismiss', 'actions']}},
  beforeEach: withHardwareBack,
  render: (args) => <KeyboardDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await expect(pressHardwareBack()).toBe(false); // closed: nothing listens
    await userEvent.click(await canvas.findByRole('button', {name: 'Open dialog'}));
    await canvas.findByRole('dialog');
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(canvas.getByText('dismiss calls: 1')).toBeInTheDocument();
    await expect(pressHardwareBack()).toBe(false);
  },
};

/** Two dialogs, one opened from the other: each press of back closes only the one on top. */
export const HardwareBackNested: Story = {
  parameters: {controls: {exclude: ['open', 'onDismiss', 'headline', 'actions']}},
  beforeEach: withHardwareBack,
  render: (args) => <NestedDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Open outer'}));
    await userEvent.click(await canvas.findByRole('button', {name: 'Open inner'}));
    await canvas.findByRole('dialog', {name: 'Inner'});
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {name: 'Inner', hidden: true})).toBeNull());
    await expect(canvas.getByRole('dialog', {name: 'Outer'})).toBeInTheDocument();
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {name: 'Outer', hidden: true})).toBeNull());
  },
};

/** VoiceOver's escape gesture dismisses the dialog, as the scrim and Android's back do. */
export const AccessibilityEscapeDismisses: Story = {
  parameters: {controls: {exclude: ['open', 'onDismiss', 'actions']}},
  render: (args) => <KeyboardDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Open dialog'}));
    await expect(accessibilityEscape(await canvas.findByRole('dialog'))).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(canvas.getByText('dismiss calls: 1')).toBeInTheDocument();
  },
};

function NoControlsDemo({args}: {args: React.ComponentProps<typeof Dialog>}) {
  const [open, setOpen] = React.useState(false);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Open dialog</Button>
      <Dialog {...args} open={open} onDismiss={() => setOpen(false)}>Your changes are being saved.</Dialog>
    </Stage>
  );
}

/**
 * #338: a dialog without controls takes focus itself. Opened from the keyboard it draws the theme's focus ring inside
 * its edge, in place of the browser's blue outline; opened with a pointer it draws none.
 */
export const NoControlsFocusRing: Story = {
  args: {headline: 'Saving draft'},
  parameters: {controls: {exclude: ['open', 'onDismiss', 'actions']}},
  render: (args) => <NoControlsDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Open dialog'});
    await step('opened from the keyboard: the ring, and no browser outline', async () => {
      trigger.focus();
      await userEvent.keyboard('{Enter}');
      await expectSurfaceFocusRing(await canvas.findByRole('dialog'));
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    });
    await step('opened with a pointer: the surface has focus and no ring', async () => {
      await userEvent.click(trigger);
      const surface = await canvas.findByRole('dialog');
      await waitFor(() => expect(surface).toHaveFocus());
      await expect(surfaceRing(surface)).toBeNull();
    });
  },
};
export const NoControlsFocusRingDark: Story = {...NoControlsFocusRing, globals: {mode: 'dark'}};

/** With a control inside, focus goes to the control: its ring shows and the surface draws none. */
export const ControlFocusLeavesSurfaceUnringed: Story = {
  parameters: {controls: {exclude: ['open', 'onDismiss', 'actions']}},
  render: (args) => <KeyboardDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', {name: 'Open dialog'})).focus();
    await userEvent.keyboard('{Enter}');
    const surface = await canvas.findByRole('dialog');
    const first = canvas.getByRole('button', {name: 'Keep editing'});
    await waitFor(() => expect(first).toHaveFocus());
    await waitFor(() => expect(first.querySelector('[data-focus-ring]')).not.toBeNull());
    await expect(surfaceRing(surface)).toBeNull();
  },
};

/** The corner radius comes from the theme: a provider with its own `shape` changes it. */
export const CornerFromTheme: Story = {
  render: (args) => {
    const theme = useTheme();
    return (
      <ThemeContext.Provider value={{...theme, shape: {...theme.shape, extraLarge: 12}} as unknown as Theme}>
        <Stage><Dialog {...args} open>Your unsaved changes will be lost.</Dialog></Stage>
      </ThemeContext.Provider>
    );
  },
  play: async ({canvasElement}) => {
    const surface = await within(canvasElement).findByRole('dialog');
    await expect(getComputedStyle(surface).borderTopLeftRadius).toBe('12px');
  },
};

/** Back while the dialog is still leaving is not its press any more: it goes on to the app or the system. */
export const HardwareBackIgnoresExit: Story = {
  parameters: {controls: {exclude: ['open', 'onDismiss', 'actions']}},
  beforeEach: withHardwareBack,
  render: (args) => <KeyboardDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Open dialog'}));
    await canvas.findByRole('dialog');
    const hold = holdExit(Animated);
    try {
      await expect(pressHardwareBack()).toBe(true);
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await expect(canvas.getByRole('dialog', {hidden: true})).toBeInTheDocument();
      await expect(pressHardwareBack()).toBe(false);
      await expect(canvas.getByText('dismiss calls: 1')).toBeInTheDocument();
      hold.release();
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    } finally {
      hold.restore();
    }
  },
};

/* The demo owns open, onDismiss and actions; the stories below are about the full-screen variant. */
const fullscreenControls = {controls: {exclude: ['open', 'onDismiss', 'actions', 'variant', 'stackedActions']}};

function FullscreenDemo({args, body}: {args: React.ComponentProps<typeof Dialog>; body?: React.ReactNode}) {
  const [open, setOpen] = React.useState(false);
  const [calls, setCalls] = React.useState(0);
  const [saved, setSaved] = React.useState(0);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>New event</Button>
      <Button variant="text" onPress={() => {}}>Behind the dialog</Button>
      <ThemedText>{'dismiss calls: ' + calls}</ThemedText>
      <ThemedText>{'saved: ' + saved}</ThemedText>
      <Dialog {...args} open={open} onDismiss={() => { setCalls((c) => c + 1); setOpen(false); }}
        actions={<Button variant="text" onPress={() => { setSaved((n) => n + 1); setOpen(false); }}>Save</Button>}>
        {body ?? <ThemedText>Invite people and choose a time.</ThemedText>}
      </Dialog>
    </Stage>
  );
}
const fullscreenArgs = {variant: 'fullscreen', headline: 'New event'} as const;
const openFullscreen = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.click(await canvas.findByRole('button', {name: 'New event'}));
  return canvas.findByRole('dialog', {name: 'New event'});
};

/** `variant="fullscreen"`: edge to edge, square corners, and a top bar with close, title and confirm over a scrolling body. */
export const Fullscreen: Story = {
  args: fullscreenArgs,
  parameters: {...fullscreenControls, a11y: {test: 'error'}},
  render: (args) => <FullscreenDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const surface = await openFullscreen(canvasElement);
    await step('the surface fills its container and has no corners', async () => {
      const box = surface.getBoundingClientRect(), stage = (surface.offsetParent as HTMLElement).getBoundingClientRect();
      for (const k of ['left', 'top', 'width', 'height'] as const) await expect(Math.abs(box[k] - stage[k]), k).toBeLessThan(1);
      await expect(getComputedStyle(surface).borderTopLeftRadius).toBe('0px');
    });
    await step('close, title and confirm share the top bar, in reading order', async () => {
      const [close, title, save] = [canvas.getByRole('button', {name: 'Close dialog'}), canvas.getByRole('heading', {name: 'New event', level: 2}), canvas.getByRole('button', {name: 'Save'})]
        .map((e) => e.getBoundingClientRect()) as [DOMRect, DOMRect, DOMRect];
      await expect(close.right).toBeLessThanOrEqual(title.left);
      await expect(title.right).toBeLessThanOrEqual(save.left);
      await expect(save.bottom).toBeLessThan(surface.getBoundingClientRect().top + 72);
      await expect(close.width).toBe(48);
    });
    await step('confirm runs its action and does not count as a dismiss', async () => {
      await userEvent.click(canvas.getByRole('button', {name: 'Save'}));
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
      await expect(canvas.getByText('saved: 1')).toBeInTheDocument();
      await expect(canvas.getByText('dismiss calls: 0')).toBeInTheDocument();
    });
  },
};
export const FullscreenDark: Story = {...Fullscreen, globals: {mode: 'dark'}};
export const FullscreenRtl: Story = {
  args: fullscreenArgs, parameters: fullscreenControls, globals: {direction: 'rtl'},
  render: (args) => <FullscreenDemo args={args} />,
  play: async ({canvasElement}) => {
    await openFullscreen(canvasElement);
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('button', {name: 'Close dialog'}).getBoundingClientRect().left)
      .toBeGreaterThan(canvas.getByRole('button', {name: 'Save'}).getBoundingClientRect().right);
  },
};

/** The close button dismisses. `closeLabel` names it; a dialog without `onDismiss` shows none, because it would do nothing. */
export const FullscreenClose: Story = {
  args: {...fullscreenArgs, closeLabel: 'Discard event'},
  parameters: fullscreenControls,
  render: (args) => <FullscreenDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await openFullscreen(canvasElement);
    await userEvent.click(canvas.getByRole('button', {name: 'Discard event'}));
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(canvas.getByText('dismiss calls: 1')).toBeInTheDocument();
  },
};

/** A long body scrolls under the top bar, and insets keep the bar and the end of the content clear of the system bars. */
export const FullscreenScrollsWithInsets: Story = {
  args: {...fullscreenArgs, insets: {top: 47, bottom: 34, left: 12, right: 12}},
  parameters: fullscreenControls,
  render: (args) => <FullscreenDemo args={args} body={<ThemedText>{Array.from({length: 80}, () => LONG).join(' ')}</ThemedText>} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const surface = await openFullscreen(canvasElement);
    const box = surface.getBoundingClientRect();
    const close = canvas.getByRole('button', {name: 'Close dialog'});
    const body = await canvas.findByRole('group', {name: 'New event'});
    await step('the bar starts below the top inset, the body ends at the edge', async () => {
      await expect(close.getBoundingClientRect().top - box.top).toBeGreaterThanOrEqual(47);
      await expect(close.getBoundingClientRect().left - box.left).toBeGreaterThanOrEqual(12);
      await expect(Math.abs(body.getBoundingClientRect().bottom - box.bottom)).toBeLessThan(1);
    });
    await step('the body scrolls to the end of its text, above the bottom inset, and the bar stays', async () => {
      const top = close.getBoundingClientRect().top;
      body.scrollTop = body.scrollHeight;
      const text = within(body).getByText(/^Your changes/).getBoundingClientRect();
      await waitFor(() => expect(box.bottom - within(body).getByText(/^Your changes/).getBoundingClientRect().bottom).toBeCloseTo(24 + 34, 0));
      await expect(text.height).toBeGreaterThan(box.height);
      await expect(close.getBoundingClientRect().top).toBe(top);
    });
  },
};

function TwoDialogs() {
  const [open, setOpen] = React.useState(0);
  return (
    <Stage>
      <Button onPress={() => setOpen(1)}>Open settings</Button>
      <Dialog open={open > 0} headline="Settings" onDismiss={() => setOpen(0)}><Button onPress={() => setOpen(2)}>Reset all</Button></Dialog>
      <Dialog open={open > 1} headline="Reset?" onDismiss={() => setOpen(1)} actions={<Button variant="text" onPress={() => setOpen(0)}>Reset and close</Button>}>It cannot be undone.</Dialog>
    </Stage>
  );
}
/** A dialog over a dialog, and one press closes both: focus returns to the control that opened the first. */
export const ClosingBothReturnsFocus: Story = {
  render: () => <TwoDialogs />,
  play: async ({canvas}) => {
    const opener = await canvas.findByRole('button', {name: 'Open settings'});
    opener.focus();
    await userEvent.keyboard('{Enter}');
    const reset = await canvas.findByRole('button', {name: 'Reset all'});
    await waitFor(() => expect(reset).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    const both = await canvas.findByRole('button', {name: 'Reset and close'});
    await waitFor(() => expect(both).toHaveFocus());
    const hold = holdExit(Animated);
    try {
      await userEvent.keyboard('{Enter}');
      await waitFor(() => expect(hold.exits).toHaveLength(2));
    } finally {
      hold.release();
      hold.restore();
    }
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(opener).toHaveFocus();
  },
};

function NoteField() {
  const [note, setNote] = React.useState('');
  return <TextField label="Note" value={note} onChangeText={setNote} />;
}
function GrowingDialog(args: React.ComponentProps<typeof Dialog>) {
  const [lines, setLines] = React.useState(1);
  return (
    <Stage>
      <Dialog {...args} open actions={<Button variant="text" onPress={() => setLines(lines === 1 ? 80 : 1)}>{lines === 1 ? 'Show details' : 'Hide details'}</Button>}>
        <NoteField />
        {Array.from({length: lines}, (_, i) => <ThemedText key={i}>{`Line ${i + 1}`}</ThemedText>)}
      </Dialog>
    </Stage>
  );
}

/** The body becomes a tab stop while it overflows and stops being one when it fits again; what was typed in it stays. */
export const BodyOverflowKeepsInput: Story = {
  args: {headline: 'New note'},
  render: (args) => <GrowingDialog {...args} />,
  play: async ({canvas}) => {
    const field = await canvas.findByRole('textbox', {name: 'Note'});
    await userEvent.type(field, 'Buy milk');
    await expect(canvas.queryByRole('group', {name: 'New note'})).toBeNull();
    await userEvent.click(canvas.getByRole('button', {name: 'Show details'}));
    await waitFor(() => expect(canvas.getByRole('textbox', {name: 'Note'}).closest('[tabindex="0"][aria-label="New note"]')).not.toBeNull());
    await expect(canvas.getByRole('textbox', {name: 'Note'})).toHaveValue('Buy milk');
    await expect(canvas.getByRole('textbox', {name: 'Note'})).toBe(field);
    await expect(canvas.getByRole('group', {name: 'New note'})).toHaveAttribute('tabindex', '0');
    await userEvent.click(canvas.getByRole('button', {name: 'Hide details'}));
    await waitFor(() => expect(canvas.queryByRole('group', {name: 'New note'})).toBeNull());
    await expect(field.closest('[aria-label="New note"]')).toBeNull();
  },
};

/** At 320dp a long title and a long confirm label wrap inside the bar instead of pushing each other off the edge. */
export const FullscreenNarrow: Story = {
  args: {...fullscreenArgs, headline: 'New event for the entire regional leadership team'},
  parameters: fullscreenControls,
  render: (args) => (
    <View style={{width: 320, height: 560}}>
      <Dialog {...args} open onDismiss={() => {}} actions={<Button variant="text">Save and send invitations</Button>}>Invite people and choose a time.</Dialog>
    </View>
  ),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const box = (await canvas.findByRole('dialog')).getBoundingClientRect();
    const title = canvas.getByRole('heading').getBoundingClientRect();
    const save = canvas.getByRole('button', {name: 'Save and send invitations'}).getBoundingClientRect();
    await expect(save.right).toBeLessThanOrEqual(box.right);
    await expect(title.right).toBeLessThanOrEqual(save.left);
    await expect(title.width).toBeGreaterThan(80);
  },
};

/** The modal keyboard contract (#227) holds for the full-screen variant. */
export const FullscreenKeyboard: Story = {
  args: fullscreenArgs,
  parameters: fullscreenControls,
  render: (args) => <FullscreenDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await expectModalKeyboard({
      trigger: await canvas.findByRole('button', {name: 'New event'}),
      findSurface: () => canvas.findByRole('dialog'),
      innerText: () => canvas.getByText('Invite people and choose a time.'),
      dismissCalls: () => Number(/\d+/.exec(canvas.getByText(/^dismiss calls:/).textContent ?? '')![0]),
      step,
    });
  },
};

/** Android's hardware back and VoiceOver's escape gesture dismiss it, once each. */
export const FullscreenBackAndEscape: Story = {
  args: fullscreenArgs,
  parameters: fullscreenControls,
  beforeEach: withHardwareBack,
  render: (args) => <FullscreenDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await openFullscreen(canvasElement);
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(accessibilityEscape(await openFullscreen(canvasElement))).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(canvas.getByText('dismiss calls: 2')).toBeInTheDocument();
    await expect(pressHardwareBack()).toBe(false);
  },
};

/** Without controls (no `onDismiss`, no `actions`) the surface takes focus and draws the theme's ring. */
export const FullscreenNoControlsFocusRing: Story = {
  args: {...fullscreenArgs, headline: 'Saving event'},
  parameters: fullscreenControls,
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    return (
      <Stage>
        <Button onPress={() => setOpen(true)}>New event</Button>
        <Dialog {...args} open={open}>Your event is being saved.</Dialog>
      </Stage>
    );
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', {name: 'New event'})).focus();
    await userEvent.keyboard('{Enter}');
    const surface = await canvas.findByRole('dialog');
    await expect(within(surface).queryByRole('button')).toBeNull();
    await expectSurfaceFocusRing(surface);
  },
};

/** A window that crosses a breakpoint swaps the variant with the dialog open: the body keeps its state and focus stays trapped. */
export const VariantSwapKeepsState: Story = {
  parameters: fullscreenControls,
  render: (args) => {
    const [full, setFull] = React.useState(false);
    const [count, setCount] = React.useState(0);
    return (
      <Stage>
        <Dialog {...args} open onDismiss={() => setCount((c) => c + 1)} variant={full ? 'fullscreen' : 'basic'}>
          <Draft />
          <Button variant="text" onPress={() => setFull((f) => !f)}>Change size</Button>
          <ThemedText>{'dismiss calls: ' + count}</ThemedText>
        </Dialog>
      </Stage>
    );
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Guests: 0'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Change size'}));
    await canvas.findByRole('button', {name: 'Close dialog'});
    await expect(canvas.getByRole('button', {name: 'Guests: 1'})).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await expect(canvas.getByText('dismiss calls: 1')).toBeInTheDocument();
  },
};
function Draft() {
  const [n, setN] = React.useState(0);
  return <Button variant="text" onPress={() => setN((v) => v + 1)}>{'Guests: ' + n}</Button>;
}

/** Text at twice its size, as the system setting does on a device: only the type grows, not the layout. */
function DoubleText({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  const typescale = Object.fromEntries(Object.entries(theme.typescale).map(([k, v]: [string, any]) => [k, {...v, fontSize: v.fontSize * 2, lineHeight: v.lineHeight * 2}]));
  return <ThemeContext.Provider value={{...theme, typescale: typescale as typeof theme.typescale}}>{children}</ThemeContext.Provider>;
}
/** A long title at 320dp and 200% text leaves the body room to scroll, and assistive technology hears all of it. */
export const FullscreenLongTitleLargeText: Story = {
  args: {...fullscreenArgs, headline: 'New event for the entire regional leadership team'},
  parameters: fullscreenControls,
  render: (args) => (
    <View style={{width: 320, height: 560}}>
      <DoubleText><Dialog {...args} open onDismiss={() => {}} actions={<Button variant="text">Save</Button>}>Invite people and choose a time.</Dialog></DoubleText>
    </View>
  ),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const dialog = await canvas.findByRole('dialog', {name: 'New event for the entire regional leadership team'});
    const box = dialog.getBoundingClientRect();
    const title = canvas.getByRole('heading').getBoundingClientRect();
    const body = document.getElementById(dialog.getAttribute('aria-describedby')!)!.getBoundingClientRect();
    await expect(title.bottom).toBeLessThanOrEqual(body.top + 1);
    await expect(body.bottom).toBeLessThanOrEqual(box.bottom + 1);
    await expect(body.height).toBeGreaterThanOrEqual(200);
    await expect(canvas.getByRole('button', {name: 'Save'}).getBoundingClientRect().right).toBeLessThanOrEqual(box.right);
  },
};

const brandFaces = {...FALLBACK_THEME.typeface, brand: 'Acme Display', plain: 'Acme Sans'};

/** A theme's own `typeface.brand` goes on the headline; the body keeps `typeface.plain` (#357). */
export const BrandTypeface: Story = {
  render: () => (
    <ThemeContext.Provider value={{...FALLBACK_THEME, typeface: brandFaces} as Theme}>
      <Demo headline="Discard draft?" initialOpen />
    </ThemeContext.Provider>
  ),
  play: async ({canvas}) => {
    await expect(getComputedStyle(await canvas.findByText('Discard draft?')).fontFamily).toContain('Acme Display');
    await expect(getComputedStyle(canvas.getByText('Your unsaved changes will be lost.')).fontFamily).not.toContain('Acme Display');
  },
};
