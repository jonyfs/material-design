import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {View, Animated} from '../../rn';
import {holdExit} from '../../testing/holdExit';
import {expectModalKeyboard} from '../../testing/expectModalKeyboard';
import {ThemedText, Rtl} from '../collections/StoryText';
import {useTheme, ThemeContext, type Theme} from '../../theme/ThemeContext';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {Button} from '../buttons/Button';
import {SideSheet} from './SideSheet';

/** The sheet is absolutely positioned, so the stage gives it a bounded frame. */
const Stage = ({children}: {children: React.ReactNode}) => (
  <View style={{height: 480, position: 'relative', overflow: 'hidden'}}>{children}</View>
);

const meta = {
  title: 'Sheets/SideSheet',
  tags: ['autodocs'],
  component: SideSheet,
  args: {open: false, variant: 'modal', headline: 'Filters', width: 320},
  argTypes: {
    variant: {control: 'select', options: ['standard', 'modal']},
    open: {control: 'boolean'},
    width: {control: {type: 'number', min: 256, max: 400}},
    headline: {control: 'text'},
  },
} satisfies Meta<typeof SideSheet>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(args: React.ComponentProps<typeof SideSheet>) {
  const [open, setOpen] = React.useState(false);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Show filters</Button>
      <SideSheet {...args} open={open} onDismiss={() => setOpen(false)}>
        <ThemedText>Choose which results to show.</ThemedText>
      </SideSheet>
    </Stage>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const Modal: Story = {render: (args) => <Demo {...args} />};
export const Standard: Story = {args: {variant: 'standard'}, render: (args) => <Demo {...args} />};
export const WithActions: Story = {
  args: {actions: <><Button variant="text">Clear filters</Button><Button variant="text">Apply filters</Button></>},
  render: (args) => <Demo {...args} />,
};
export const OpenInline: Story = {
  args: {open: true, variant: 'standard'},
  render: (args) => (
    <Stage>
      <SideSheet {...args}>
        <ThemedText>Choose which results to show.</ThemedText>
      </SideSheet>
    </Stage>
  ),
};
export const LongHeadlineAndContent: Story = {
  args: {open: true, headline: 'Filter the list of all projects by owner, status and due date', actions: <><Button variant="text">Clear filters</Button><Button variant="text">Apply filters</Button></>},
  render: (args) => (
    <Stage>
      <SideSheet {...args}>
        {Array.from({length: 20}, (_, i) => <ThemedText key={i}>Owner {i + 1}</ThemedText>)}
      </SideSheet>
    </Stage>
  ),
};

/** The accessible name of the close button can be replaced. */
export const CloseLabelOverride: Story = {
  args: {open: true, onDismiss: () => {}, closeLabel: 'Dismiss panel'},
  play: async () => {
    await expect(await within(document.body).findByRole('button', {name: 'Dismiss panel'})).toBeTruthy();
  },
};

function ExitDemo({args}: {args: React.ComponentProps<typeof SideSheet>}) {
  const [open, setOpen] = React.useState(false);
  const [calls, setCalls] = React.useState(0);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Show filters</Button>
      <ThemedText>{'dismiss calls: ' + calls}</ThemedText>
      <SideSheet {...args} open={open} onDismiss={() => { setCalls((c) => c + 1); setOpen(false); }}>
        <ThemedText>Content</ThemedText>
      </SideSheet>
    </Stage>
  );
}
/** While it leaves, the surface is hidden from assistive tech and not modal, and the scrim takes no second press. */
export const ExitIsInert: Story = {
  args: {variant: 'modal'},
  render: (args) => <ExitDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Show filters'}));
    const surface = await canvas.findByRole('dialog');
    const scrim = (surface.previousElementSibling as HTMLElement).getBoundingClientRect(); // the fade wrapper fills the scrim
    const x = scrim.left + 6, y = scrim.top + scrim.height / 2;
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
  args: {variant: 'modal'},
  render: (args) => <ExitDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Show filters'});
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
    await step('the close control returns focus to the trigger', async () => {
      await openFromKeyboard();
      (await canvas.findByRole('button', {name: 'Close panel'})).click();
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

const slideOffset = (el: HTMLElement) => {
  const m = /matrix\(([^)]+)\)/.exec(getComputedStyle(el).transform);
  return m ? Number(m[1]!.split(',')[4]) : 0;
};

async function exitHalfWay(canvasElement: HTMLElement) {
  const canvas = within(canvasElement);
  const hold = holdExit(Animated);
  try {
    await userEvent.click(await canvas.findByRole('button', {name: 'Show filters'}));
    const surface = await canvas.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(hold.exits).toHaveLength(1));
    await expect(hold.exits[0]!.duration).toBe(200); // short4
    return slideOffset(surface);
  } finally {
    hold.release();
    hold.restore();
  }
}

/** The modal sheet slides toward the inline end while it leaves: half way out it sits 160 dp to the right in LTR. */
export const ExitSlidesToInlineEnd: Story = {
  args: {variant: 'modal', width: 320},
  render: (args) => <ExitDemo args={args} />,
  play: async ({canvasElement}) => {
    await expect(await exitHalfWay(canvasElement)).toBe(160);
  },
};

/** Under right-to-left layout the inline end is the left edge, so the sheet slides to the left. */
export const ExitSlidesToInlineEndRtl: Story = {
  args: {variant: 'modal', width: 320},
  render: (args) => <Rtl><ExitDemo args={args} /></Rtl>,
  play: async ({canvasElement}) => {
    await expect(await exitHalfWay(canvasElement)).toBe(-160);
  },
};

function KeyboardDemo({args}: {args: React.ComponentProps<typeof SideSheet>}) {
  const [open, setOpen] = React.useState(false);
  const [calls, setCalls] = React.useState(0);
  return (
    <Stage>
      <Button onPress={() => setOpen(true)}>Show filters</Button>
      <Button variant="text" onPress={() => {}}>Behind the sheet</Button>
      <ThemedText>{'dismiss calls: ' + calls}</ThemedText>
      <SideSheet {...args} open={open} onDismiss={() => { setCalls((c) => c + 1); setOpen(false); }}
        actions={<><Button variant="text" onPress={() => {}}>Clear filters</Button><Button variant="text" onPress={() => {}}>Apply filters</Button></>}>
        <ThemedText>Choose which results to show.</ThemedText>
      </SideSheet>
    </Stage>
  );
}

/** The modal keyboard contract (#227): reached by Tab, focus moves in, stays in (also after a click on its text), Escape closes once, focus returns. */
export const KeyboardFocusContract: Story = {
  args: {variant: 'modal'},
  /* The demo owns open and onDismiss, and the contract is the modal one: those controls would change nothing or break it. */
  parameters: {controls: {exclude: ['open', 'onDismiss', 'variant']}},
  render: (args) => <KeyboardDemo args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    await expectModalKeyboard({
      trigger: await canvas.findByRole('button', {name: 'Show filters'}),
      findSurface: () => canvas.findByRole('dialog'),
      innerText: () => canvas.getByText('Choose which results to show.'),
      dismissCalls: () => Number(/\d+/.exec(canvas.getByText(/^dismiss calls:/).textContent ?? '')![0]),
      step,
    });
  },
};

/** The headline is announced as a heading, so a screen reader can jump to it. */
export const HeadlineIsHeading: Story = {
  args: {open: true, onDismiss: () => {}, headline: 'Filters'},
  play: async () => {
    await expect(await within(document.body).findByRole('heading', {name: 'Filters', level: 2})).toBeInTheDocument();
  },
};

/** Android's hardware back dismisses a modal side sheet, once. */
export const HardwareBackDismisses: Story = {
  args: {variant: 'modal'},
  parameters: {controls: {exclude: ['open', 'onDismiss', 'variant']}},
  beforeEach: withHardwareBack,
  render: (args) => <ExitDemo args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole('button', {name: 'Show filters'}));
    await canvas.findByRole('dialog');
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(canvas.getByText('dismiss calls: 1')).toBeInTheDocument();
    await expect(pressHardwareBack()).toBe(false);
  },
};

/** A standard side sheet is part of the page: back is left to the app. */
export const StandardLeavesHardwareBack: Story = {
  args: {variant: 'standard', open: true, onDismiss: () => {}},
  beforeEach: withHardwareBack,
  render: (args) => <Stage><SideSheet {...args}><ThemedText>Choose which results to show.</ThemedText></SideSheet></Stage>,
  play: async () => {
    await expect(pressHardwareBack()).toBe(false);
  },
};

/** The close button has the shared state layer and focus ring, and its glyph is the `Icon` component. */
export const CloseButtonStateLayers: Story = {
  args: {open: true, variant: 'modal', onDismiss: () => {}},
  render: (args) => <Stage><SideSheet {...args}><ThemedText>Choose which results to show.</ThemedText></SideSheet></Stage>,
  play: async ({canvasElement}) => {
    const close = await within(canvasElement).findByRole('button', {name: 'Close panel'});
    (document.activeElement as HTMLElement | null)?.blur(); // the modal focused it on open
    await expectStateLayers(close);
  },
};

/** The corner radius comes from the theme: a provider with its own `shape` changes it. */
export const CornerFromTheme: Story = {
  args: {open: true, variant: 'modal'},
  render: (args) => {
    const theme = useTheme();
    return (
      <ThemeContext.Provider value={{...theme, shape: {...theme.shape, extraLarge: 12}} as unknown as Theme}>
        <Stage><SideSheet {...args}><ThemedText>Choose which results to show.</ThemedText></SideSheet></Stage>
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
      <SideSheet variant="standard" open={open}>
        <Button onPress={() => { setCalls((c) => c + 1); setOpen(false); }}>Apply</Button>
      </SideSheet>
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

/** In a container that does not clip, flush with the window's end edge: half way out the sheet does not make the page scroll sideways. */
const exitKeepsPageWidth: Story['play'] = async ({canvasElement}) => {
  const canvas = within(canvasElement);
  const page = document.scrollingElement!;
  const hold = holdExit(Animated);
  try {
    await userEvent.click(await canvas.findByRole('button', {name: 'Toggle filters'}));
    await canvas.findByText('Content');
    const before = page.scrollWidth;
    canvas.getByRole('button', {name: 'Toggle filters', hidden: true}).click();
    await waitFor(() => expect(hold.exits).toHaveLength(1));
    await waitFor(() => expect(canvas.getByText('Content').getBoundingClientRect().right).toBeGreaterThan(page.clientWidth));
    await expect(page.scrollWidth).toBe(before);
  } finally {
    hold.release();
    hold.restore();
  }
};
function Unclipped({args}: {args: React.ComponentProps<typeof SideSheet>}) {
  const [open, setOpen] = React.useState(false);
  return (
    <View style={{height: 480, position: 'relative', marginHorizontal: -24}}>
      <View style={{alignItems: 'flex-start'}}><Button onPress={() => setOpen((o) => !o)}>Toggle filters</Button></View>
      <SideSheet {...args} open={open} onDismiss={() => setOpen(false)}><ThemedText>Content</ThemedText></SideSheet>
    </View>
  );
}
const unclippedControls = {controls: {exclude: ['open', 'onDismiss', 'variant']}};
export const ExitKeepsPageWidth: Story = {args: {variant: 'modal'}, parameters: unclippedControls, render: (args) => <Unclipped args={args} />, play: exitKeepsPageWidth};
export const StandardExitKeepsPageWidth: Story = {...ExitKeepsPageWidth, args: {variant: 'standard'}};
