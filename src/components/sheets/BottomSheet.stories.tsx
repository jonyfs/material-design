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
    bottomInset: {control: 'number'},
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

const fullMotionOnly = () => {
  (globalThis as any).__mdReducedMotion = false;
  return () => { delete (globalThis as any).__mdReducedMotion; };
};

/** Parks every enter at `at` (0 is its first frame), the mirror of `holdExit`: under Vitest an enter otherwise jumps to its end. */
function holdEnter(at: number) {
  const animated = Animated as any;
  const original = animated.timing;
  const held: (() => void)[] = [];
  animated.timing = (value: any, config: any) => {
    if (config.toValue !== 1) return original(value, config);
    return {
      start: (done?: (r: {finished: boolean}) => void) => {
        value.setValue(at);
        held.push(() => { value.setValue(1); done?.({finished: true}); });
      },
      stop: () => {},
      reset: () => {},
    };
  };
  return {held, release: () => { for (const f of held.splice(0)) f(); }, restore: () => { animated.timing = original; }};
}
const translateY = (el: HTMLElement) => new DOMMatrix(getComputedStyle(el).transform).m42;

const contacts = (n: number) => Array.from({length: n}, (_, i) => <ThemedText key={i}>Contact {i + 1} can view and comment on this album.</ThemedText>);

/** A sheet whose content can grow while it is open. */
function TravelDemo({args, rows = 2}: {args: React.ComponentProps<typeof BottomSheet>; rows?: number}) {
  const [open, setOpen] = React.useState(false);
  const [count, setCount] = React.useState(rows);
  return (
    <View testID="stage" style={{height: 480, position: 'relative', overflow: 'hidden'}}>
      <Button onPress={() => setOpen((o) => !o)}>Share album</Button>
      <BottomSheet {...args} open={open} onDismiss={() => setOpen(false)}>
        {contacts(count)}
        <Button variant="text" onPress={() => setCount((c) => c + 4)}>Show more</Button>
      </BottomSheet>
    </View>
  );
}
const travelControls = {controls: {exclude: ['open', 'onDismiss']}};
/** The animated surface: the direct parent of the scroll view that holds the content. */
const surfaceOf = (canvasElement: HTMLElement) => {
  let el: HTMLElement | null = within(canvasElement).getByText(/^Contact 1 can/);
  while (el && getComputedStyle(el).borderTopLeftRadius === '0px') el = el.parentElement;
  return el!;
};

const entersFrom = (at: number): Story['play'] => async ({canvasElement}) => {
  const canvas = within(canvasElement);
  const hold = holdEnter(at);
  try {
    (await canvas.findByText('Share album')).click();
    await waitFor(() => expect(hold.held).toHaveLength(1));
    const surface = surfaceOf(canvasElement);
    await expect(surface.offsetHeight).toBeGreaterThan(100);
    await expect(translateY(surface)).toBeCloseTo(surface.offsetHeight * (1 - at), 0);
    if (at === 0) { // nothing of the sheet shows on the first frame
      const stage = canvas.getByTestId('stage').getBoundingClientRect();
      await expect(surface.getBoundingClientRect().top).toBeGreaterThanOrEqual(stage.bottom - 1);
    }
    hold.release();
    await waitFor(() => expect(translateY(surface)).toBe(0));
  } finally {
    hold.restore();
  }
};

/** The first frame of the enter: the sheet is exactly its own height below the edge, so nothing of it flashes. */
export const EntersFromEdge: Story = {
  args: {variant: 'modal', header: 'Share album'}, parameters: travelControls, beforeEach: fullMotionOnly,
  render: (args) => <TravelDemo args={args} />, play: entersFrom(0),
};
/** A tall sheet travels its laid-out height, not the `height` it asked for. */
export const TallSheetTravel: Story = {
  args: {variant: 'modal', header: 'Share album', height: 900}, parameters: travelControls, beforeEach: fullMotionOnly,
  render: (args) => <TravelDemo args={args} rows={14} />, play: entersFrom(0.5),
};
/** A standard sheet slides from the edge too, without a scrim: the page beside it still answers. */
export const NonModalSheet: Story = {
  args: {variant: 'standard', header: 'Share album'}, parameters: travelControls, beforeEach: fullMotionOnly,
  render: (args) => <TravelDemo args={args} />,
  play: async (ctx) => {
    await entersFrom(0)!(ctx);
    const canvas = within(ctx.canvasElement);
    const trigger = canvas.getByRole('button', {name: 'Share album'});
    const r = trigger.getBoundingClientRect();
    await expect(trigger.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))).toBe(true);
    await userEvent.click(trigger);
    await waitFor(() => expect(canvas.queryByText(/^Contact 1 can/)).toBeNull());
  },
};
/** A tall standard sheet stops at 92% of its container and scrolls, as the modal one does. */
export const TallNonModalSheet: Story = {
  args: {variant: 'standard', header: 'Share album'}, parameters: travelControls,
  render: (args) => <TravelDemo args={args} rows={40} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Share album'}));
    await canvas.findByText(/^Contact 1 can/);
    await expect(surfaceOf(canvasElement).offsetHeight).toBeLessThanOrEqual(Math.ceil(480 * 0.92));
  },
};
/** Content that grows while the sheet is open does not move it off its edge, and the exit travels the new height. */
export const ContentHeightChange: Story = {
  args: {variant: 'modal', header: 'Share album'}, parameters: travelControls, beforeEach: fullMotionOnly,
  render: (args) => <TravelDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    (await canvas.findByText('Share album')).click();
    const more = await canvas.findByRole('button', {name: 'Show more'});
    const surface = surfaceOf(canvasElement);
    const before = surface.offsetHeight;
    await userEvent.click(more);
    await waitFor(() => expect(surface.offsetHeight).toBeGreaterThan(before + 40));
    await expect(translateY(surface)).toBe(0);
    const hold = holdExit(Animated);
    try {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await waitFor(() => expect(translateY(surface)).toBeCloseTo(surface.offsetHeight / 2, 0));
      hold.release();
      await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    } finally {
      hold.restore();
    }
  },
};
/** Reduced motion: the sheet fades in where it rests and does not travel. */
export const ReducedMotionFades: Story = {
  args: {variant: 'modal', header: 'Share album'}, parameters: travelControls, globals: {motion: 'reduced'},
  render: (args) => <TravelDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const hold = holdEnter(0.5);
    try {
      (await canvas.findByText('Share album')).click();
      await waitFor(() => expect(hold.held).toHaveLength(1));
      const surface = surfaceOf(canvasElement);
      await expect(translateY(surface)).toBe(0);
      await expect(getComputedStyle(surface).opacity).toBe('0.5');
      hold.release();
    } finally {
      hold.restore();
    }
  },
};
/** `bottomInset` keeps the end of the content above a home indicator; the surface still reaches the edge. */
export const BottomInset: Story = {
  args: {open: true, variant: 'modal', header: 'Share album', bottomInset: 34},
  render: (args) => (<Stage><BottomSheet {...args}><Content /></BottomSheet></Stage>),
  play: async ({canvasElement, args}) => {
    const canvas = within(canvasElement);
    const surface = (await canvas.findByRole('dialog')).getBoundingClientRect();
    const text = canvas.getByText(/^Choose how you want/).getBoundingClientRect();
    await expect(surface.bottom - text.bottom).toBeCloseTo(24 + (args.bottomInset ?? 0), 0);
  },
};

/** Content that arrives half way through the enter: the sheet is still half of its new height away, and lands on its edge. */
export const ContentGrowsWhileEntering: Story = {
  args: {variant: 'modal', header: 'Share album'}, parameters: travelControls, beforeEach: fullMotionOnly,
  render: (args) => <TravelDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const hold = holdEnter(0.5);
    try {
      (await canvas.findByText('Share album')).click();
      await waitFor(() => expect(hold.held).toHaveLength(1));
      const surface = surfaceOf(canvasElement);
      const before = surface.offsetHeight;
      canvas.getByRole('button', {name: 'Show more'}).click();
      await waitFor(() => expect(surface.offsetHeight).toBeGreaterThan(before + 40));
      await waitFor(() => expect(translateY(surface)).toBeCloseTo(surface.offsetHeight / 2, 0));
      hold.release();
      await waitFor(() => expect(translateY(surface)).toBe(0));
    } finally {
      hold.restore();
    }
  },
};

/** Open in a stage as wide as the window, to compare the sheet's width with it. */
const widthStage = (args: React.ComponentProps<typeof BottomSheet>) => (
  <View testID="stage" style={{height: 480, position: 'relative', overflow: 'hidden'}}><BottomSheet {...args}><Content /></BottomSheet></View>
);
const sheetAndStage = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  const surface = (await canvas.findByRole('dialog')).getBoundingClientRect();
  return {surface, stage: canvas.getByTestId('stage').getBoundingClientRect()};
};

/** On a wide window the sheet stops at the M3 maximum of 640dp and stays centred; the scrim still covers the rest. */
export const WideWindowMaxWidth: Story = {
  args: {open: true, variant: 'modal', header: 'Share album'}, globals: {viewport: {value: 'desktop'}}, render: widthStage,
  play: async ({canvasElement}) => {
    const {surface, stage} = await sheetAndStage(canvasElement);
    await expect(stage.width).toBeGreaterThan(640);
    await expect(surface.width).toBeCloseTo(640, 0);
    await expect(surface.left - stage.left).toBeCloseTo(stage.right - surface.right, 0);
  },
};
/** On a phone the sheet spans the whole window. */
export const PhoneFullWidth: Story = {
  args: {open: true, variant: 'modal', header: 'Share album'}, globals: {viewport: {value: 'phone'}}, render: widthStage,
  play: async ({canvasElement}) => {
    const {surface, stage} = await sheetAndStage(canvasElement);
    await expect(stage.width).toBeLessThanOrEqual(360);
    await expect(surface.width).toBeCloseTo(stage.width, 0);
  },
};

/** A caller's side margins inset the sheet on a phone. */
export const PhoneSideMargins: Story = {
  args: {open: true, variant: 'modal', header: 'Share album', style: {marginHorizontal: 16}}, globals: {viewport: {value: 'phone'}}, render: widthStage,
  play: async ({canvasElement}) => {
    const {surface, stage} = await sheetAndStage(canvasElement);
    await expect(surface.left - stage.left).toBeCloseTo(16, 0);
    await expect(surface.width).toBeCloseTo(stage.width - 32, 0);
  },
};
/** With side margins on a wide window the sheet keeps its 640dp and stays centred. */
export const WideWindowSideMargins: Story = {
  args: {...WideWindowMaxWidth.args, style: {marginHorizontal: 16}}, globals: {viewport: {value: 'desktop'}}, render: widthStage,
  play: WideWindowMaxWidth.play,
};

/** The sheet owns `alignSelf`: a caller's value does not lift it off the bottom edge. */
export const CallerAlignSelfCenter: Story = {
  args: {open: true, variant: 'modal', header: 'Share album', style: {alignSelf: 'center'}}, globals: {viewport: {value: 'phone'}}, render: widthStage,
  play: async ({canvasElement}) => {
    await waitFor(async () => {
      const {surface, stage} = await sheetAndStage(canvasElement);
      await expect(surface.bottom).toBeCloseTo(stage.bottom, 0);
    });
  },
};
/** Nor does `stretch` grow it past its content. */
export const CallerAlignSelfStretch: Story = {
  args: {...CallerAlignSelfCenter.args, style: {alignSelf: 'stretch'}}, globals: {viewport: {value: 'phone'}}, render: widthStage,
  play: async ({canvasElement}) => {
    await waitFor(async () => {
      const {surface, stage} = await sheetAndStage(canvasElement);
      await expect(surface.bottom).toBeCloseTo(stage.bottom, 0);
      await expect(surface.height).toBeLessThan(stage.height / 2);
    });
  },
};
