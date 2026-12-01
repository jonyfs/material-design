import React from 'react';
import {View, useWindowDimensions} from 'react-native';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Button} from '../buttons/Button';
import {Dialog} from './Dialog';
import {ThemedText, Rtl, LONG} from './StoryText';
import {expect, userEvent, waitFor, within} from 'storybook/test';

const meta = {
  title: 'Collections/Dialog',
  tags: ['autodocs'],
  component: Dialog,
  args: {headline: 'Discard draft?', stackedActions: false},
  argTypes: {stackedActions: {control: 'boolean'}},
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
      const scrim = surface.previousElementSibling!.querySelector('[aria-hidden]') as HTMLElement; // the fade wrapper holds the scrim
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
/** Reduced motion: no exit animation, the dialog is gone on the next frame. */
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
