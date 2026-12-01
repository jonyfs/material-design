import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {View, Pressable} from '../../rn';
import {ThemedText} from '../collections/StoryText';
import {Button} from '../buttons/Button';
import {BottomSheet} from './BottomSheet';
import {expectHitTarget} from '../../testing/expectHitTarget';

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
  args: {open: true, onHeightChange: () => {}, handleLabel: 'Resize sheet'},
  play: async () => {
    await expect(await within(document.body).findByLabelText('Resize sheet')).toHaveAttribute('aria-expanded');
  },
};

/** The drag handle is a 4dp bar inside a 48dp button: the M3 minimum target. */
export const HandleTarget: Story = {
  args: {open: true, onHeightChange: () => {}},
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
  args: {variant: 'modal'},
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

/** Growing the handle to a 48dp target must not move the content: the header stays 28dp below the surface top. */
export const HandleKeepsLayout: Story = {
  args: {open: true, onHeightChange: () => {}, header: 'Layout probe'},
  play: async () => {
    const body = within(document.body);
    const handle = await body.findByLabelText('Adjust sheet height');
    const title = await body.findByText('Layout probe');
    const surface = handle.closest('[role="dialog"]') ?? handle.parentElement;
    const offset = title.getBoundingClientRect().top - (surface as Element).getBoundingClientRect().top;
    expect(Math.round(offset)).toBeLessThanOrEqual(30);
    expect(Math.round(offset)).toBeGreaterThanOrEqual(28);
    expectHitTarget(handle, {height: 48, width: 48});
  },
};

/**
 * The handle reaches 48dp by growing UPWARD over the scrim (nothing lives there), never downward over the
 * content: the first 20dp of a 40dp first button still answers the button, not the handle. The sheet's
 * surface does not clip, so the 20dp above its top edge is reachable; the sheet is at most 92% of the
 * screen, so that room exists on any screen taller than 250dp.
 */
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
