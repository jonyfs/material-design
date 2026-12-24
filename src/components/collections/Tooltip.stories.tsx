import React from 'react';
import {View, Pressable, Animated} from '../../rn';
import {holdExit} from '../../testing/holdExit';
import {expectTabOrder, expectVisibleFocus} from '../../testing/expectKeyboardFocus';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {Button} from '../buttons/Button';
import {Tooltip, useTooltipTrigger} from './Tooltip';
import {ThemedText} from './StoryText';
import {expectStateLayers} from '../../testing/expectStateLayer';

const meta = {
  title: 'Collections/Tooltip',
  tags: ['autodocs'],
  component: Tooltip,
  args: {variant: 'plain', placement: 'bottom', children: 'Add to favorites'},
  argTypes: {
    variant: {control: 'select', options: ['plain', 'rich']},
    placement: {control: 'select', options: ['top', 'bottom', 'left', 'right']},
  },
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

function Demo(props: React.ComponentProps<typeof Tooltip>) {
  const [open, setOpen] = React.useState(false);
  return (
    <View style={{alignItems: 'flex-start', gap: 8, padding: 48}}>
      {props.placement === 'top' && <Tooltip {...props} open={open} onDismiss={() => setOpen(false)} />}
      <Button variant="tonal" onPress={() => setOpen((o) => !o)}>Toggle tooltip</Button>
      {props.placement !== 'top' && <Tooltip {...props} open={open} onDismiss={() => setOpen(false)} />}
    </View>
  );
}

export const Default: Story = {render: (args) => <Demo {...args} />};
export const Plain: Story = {render: (args) => <Demo {...args} />};
export const Top: Story = {args: {placement: 'top'}, render: (args) => <Demo {...args} />};
export const Rich: Story = {
  args: {variant: 'rich', subhead: 'Favorites', children: 'Saved items appear in your library.', actions: [{label: 'Learn more'}]},
  render: (args) => <Demo {...args} />,
};
export const LongRich: Story = {
  args: {variant: 'rich', subhead: 'Why am I seeing this suggestion?', children: 'Suggestions are based on the items you saved most recently and on what people with similar libraries opened this week.', actions: [{label: 'Manage suggestions'}, {label: 'Turn off'}]},
  render: (args) => <Demo {...args} />,
};
export const LongPlain: Story = {args: {children: 'Add this item to your favorites list'}, render: (args) => <Demo {...args} />};
/** Leaving takes the hint exit token (short2, 100ms): held half way (see `holdExit`) the tooltip is still mounted, then it is gone. */
export const ExitMotion: Story = {
  render: (args) => <Demo {...args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const toggle = await canvas.findByRole('button', {name: 'Toggle tooltip'});
    toggle.click();
    await canvas.findByRole('tooltip');
    const hold = holdExit(Animated);
    try {
      toggle.click();
      await step('it runs the short2 exit and stays mounted while it leaves', async () => {
        await waitFor(() => expect(hold.exits).toHaveLength(1));
        await expect(hold.exits[0]!.duration).toBe(100);
        await expect(canvas.getByRole('tooltip')).toBeInTheDocument();
      });
    } finally {
      hold.release();
      hold.restore();
    }
    await step('then it is gone', async () => {
      await waitFor(() => expect(canvas.queryByRole('tooltip')).toBeNull());
    });
  },
};

function WiredDemo(props: React.ComponentProps<typeof Tooltip>) {
  const {open, tooltipId, triggerProps, contentProps} = useTooltipTrigger();
  return (
    <View style={{alignItems: 'flex-start', gap: 8, padding: 48}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Favorite" style={{padding: 12}} {...triggerProps}>
        <ThemedText>Favorite</ThemedText>
      </Pressable>
      <Tooltip {...props} open={open} id={tooltipId} {...contentProps} />
    </View>
  );
}

/** `useTooltipTrigger`: hover and keyboard focus open the tooltip, Escape closes it, and the trigger points at it with `aria-describedby`. */
export const Wired: Story = {
  render: (args) => <WiredDemo {...args} />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const trigger = c.getByRole('button', {name: 'Favorite'});
    await expect(c.queryByRole('tooltip')).toBeNull();
    /* #225: Tab from a fresh page lands on the trigger with a visible indicator (and focus opens the tooltip). */
    await expectTabOrder(canvasElement, [trigger]);
    const tip = await c.findByRole('tooltip');
    await expect(trigger).toHaveAttribute('aria-describedby', tip.id);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('tooltip')).toBeNull());
    await userEvent.hover(trigger);
    await expect(await c.findByRole('tooltip')).toBeVisible();
  },
};

/** WCAG 1.4.13 hoverable: the pointer can leave the trigger and rest on the tooltip without it closing. */
export const HoverableContent: Story = {
  render: (args) => <WiredDemo {...args} />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const trigger = c.getByRole('button', {name: 'Favorite'});
    await userEvent.hover(trigger);
    const tip = await c.findByRole('tooltip');
    await userEvent.hover(tip); // one pointer move: leaves the trigger, enters the tooltip
    await userEvent.unhover(trigger); // make the trigger's leave certain: only the tooltip itself can now hold it open
    await new Promise((r) => setTimeout(r, 300));
    await expect(c.getByRole('tooltip')).toBeVisible();
    const body = canvasElement.ownerDocument.body;
    tip.dispatchEvent(new MouseEvent('mouseout', {bubbles: true, relatedTarget: body}));
    body.dispatchEvent(new MouseEvent('mouseover', {bubbles: true, relatedTarget: tip}));
    await waitFor(() => expect(c.queryByRole('tooltip')).toBeNull());
  },
};

/** Escape dismisses while the tooltip is shown from hover, even though keyboard focus is elsewhere. */
export const EscapeFromElsewhere: Story = {
  render: (args) => <WiredDemo {...args} />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.hover(c.getByRole('button', {name: 'Favorite'}));
    await expect(await c.findByRole('tooltip')).toBeVisible();
    await expect(document.activeElement).not.toBe(c.getByRole('button', {name: 'Favorite'}));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('tooltip')).toBeNull());
  },
};

function ComposeDemo({spies}: {spies: Record<string, () => void>}) {
  const {open, tooltipId, getTriggerProps} = useTooltipTrigger();
  return (
    <View style={{alignItems: 'flex-start', gap: 8, padding: 48}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Favorite" style={{padding: 12}} {...getTriggerProps(spies)}>
        <ThemedText>Favorite</ThemedText>
      </Pressable>
      <Tooltip open={open} id={tooltipId}>Add to favorites</Tooltip>
    </View>
  );
}

/** The caller's own handlers still run, and run first, when the trigger props are composed. */
export const ComposedHandlers: Story = {
  render: () => {
    const calls: string[] = [];
    (globalThis as {__tipCalls?: string[]}).__tipCalls = calls;
    const spies = Object.fromEntries(['onHoverIn', 'onFocus', 'onBlur'].map((k) => [k, () => { calls.push(k); }]));
    return <ComposeDemo spies={spies} />;
  },
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const calls = (globalThis as {__tipCalls?: string[]}).__tipCalls as string[];
    const trigger = c.getByRole('button', {name: 'Favorite'});
    await userEvent.hover(trigger);
    await expect(await c.findByRole('tooltip')).toBeVisible();
    await userEvent.tab();
    await userEvent.tab();
    await expect(calls).toContain('onHoverIn');
    await expect(calls).toContain('onFocus');
    await expect(calls).toContain('onBlur');
  },
};

/** Two triggers on one page get distinct ids, each pointed at by its own `aria-describedby`. */
export const UniqueIds: Story = {
  render: (args) => (<View><WiredDemo {...args} /><WiredDemo {...args} /></View>),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const [a, b] = c.getAllByRole('button', {name: 'Favorite'});
    await userEvent.hover(a);
    const tipA = await c.findByRole('tooltip');
    await userEvent.unhover(a);
    await userEvent.hover(b);
    await waitFor(() => expect(c.getAllByRole('tooltip').length).toBeGreaterThan(0));
    const tipB = c.getAllByRole('tooltip').find((t) => t.id !== tipA.id) ?? c.getAllByRole('tooltip')[0];
    await expect(b).toHaveAttribute('aria-describedby', tipB.id);
    await expect(tipA.id).not.toBe(tipB.id);
  },
};

/** The rich tooltip carries the id too, so the trigger's `aria-describedby` resolves to the dialog. */
export const RichWiredId: Story = {
  args: {variant: 'rich', subhead: 'Favorites', children: 'Saved items appear in your library.', actions: [{label: 'Learn more'}]},
  render: (args) => <WiredDemo {...args} />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const trigger = c.getByRole('button', {name: 'Favorite'});
    /* #225: Tab from a fresh page lands on the trigger with a visible indicator (and focus opens the tooltip). */
    await expectTabOrder(canvasElement, [trigger]);
    const tip = await c.findByRole('dialog', {name: 'Favorites'});
    await expect(tip.id).not.toBe('');
    await expect(trigger).toHaveAttribute('aria-describedby', tip.id);
    /* #225: the rich tooltip's action is the next Tab stop, so it is reachable from the keyboard, with a visible indicator. */
    const action = within(tip).getByRole('button', {name: 'Learn more'});
    await userEvent.tab();
    await waitFor(() => expect(document.activeElement).toBe(action));
    await expectVisibleFocus(action);
    /* Escape from inside closes the tooltip and gives focus back to the trigger, not to the body. */
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(c.queryByRole('dialog', {name: 'Favorites'})).toBeNull());
    await expect(document.activeElement).toBe(trigger);
  },
};

/**
 * Touch persistence on the real handlers: a long press opens the tooltip and it stays open after the finger
 * lifts, while a plain tap does not open it at all. The pointer is moved off the trigger before reading, so
 * hover cannot be what holds it open: only the long press can. A tap elsewhere then closes it.
 */
export const LongPressStaysOpen: Story = {
  render: (args) => <WiredDemo {...args} />,
  play: async ({canvasElement, step}) => {
    const c = within(canvasElement);
    const user = userEvent.setup(); // one instance: the pressed button is state it keeps between calls
    const trigger = c.getByRole('button', {name: 'Favorite'});
    const away = canvasElement.ownerDocument.body;
    /* A touch does not move keyboard focus to the trigger, and focus alone would open the tooltip, so the
       mouse stand-in must not focus it either: cancelling mousedown keeps focus where it was. */
    const noFocus = (e: Event) => e.preventDefault();
    trigger.addEventListener('mousedown', noFocus);
    await step('a short tap, then the pointer leaves: nothing is left open', async () => {
      await user.pointer([{keys: '[MouseLeft>]', target: trigger}, {keys: '[/MouseLeft]'}]);
      await user.unhover(trigger);
      await new Promise((r) => setTimeout(r, 150));
      await expect(c.queryByRole('tooltip')).toBeNull();
    });
    await step('a long press opens it and it survives the release and the pointer leaving', async () => {
      await user.pointer([{keys: '[MouseLeft>]', target: trigger}]);
      await waitFor(() => expect(c.getByRole('tooltip')).toBeVisible(), {timeout: 2000});
      await user.pointer({keys: '[/MouseLeft]'});
      await user.unhover(trigger);
      await new Promise((r) => setTimeout(r, 300));
      await expect(c.getByRole('tooltip')).toBeVisible();
    });
    await step('a tap elsewhere closes it', async () => {
      await user.pointer([{keys: '[MouseLeft>]', target: away}, {keys: '[/MouseLeft]'}]);
      await waitFor(() => expect(c.queryByRole('tooltip')).toBeNull());
    });
  },
};

/** The rich tooltip can leave the tree while one of its actions has focus: here its action hides it. */
function UnmountDemo(props: React.ComponentProps<typeof Tooltip>) {
  const {open, tooltipId, triggerProps, contentProps} = useTooltipTrigger();
  const [shown, setShown] = React.useState(true);
  return (
    <View style={{alignItems: 'flex-start', gap: 8, padding: 48}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Favorite" style={{padding: 12}} {...triggerProps}>
        <ThemedText>Favorite</ThemedText>
      </Pressable>
      <ThemedText>{'tooltip open: ' + (open ? 'yes' : 'no')}</ThemedText>
      {shown ? <Tooltip {...props} open={open} id={tooltipId} {...contentProps} actions={[{label: 'Hide tips', onPress: () => setShown(false)}]} /> : null}
    </View>
  );
}

/**
 * #338: removing a focused element fires no blur, so an action that unmounts the tooltip under the keyboard focus
 * would leave `within` set and the trigger's tooltip open with nothing on screen. The content resets it as it goes.
 */
export const UnmountUnderFocusCloses: Story = {
  args: {variant: 'rich', subhead: 'Favorites', children: 'Saved items appear in your library.'},
  /* The demo owns open, id and the action that hides the tooltip; the case needs a rich one. */
  parameters: {controls: {exclude: ['open', 'id', 'actions', 'variant', 'onDismiss']}},
  render: (args) => <UnmountDemo {...args} />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expectTabOrder(canvasElement, [c.getByRole('button', {name: 'Favorite'})]);
    const tip = await c.findByRole('dialog', {name: 'Favorites'});
    const action = within(tip).getByRole('button', {name: 'Hide tips'});
    await userEvent.tab();
    await waitFor(() => expect(document.activeElement).toBe(action));
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(c.queryByRole('dialog', {name: 'Favorites'})).toBeNull());
    await waitFor(() => expect(c.getByText('tooltip open: no')).toBeInTheDocument());
  },
};

function OddShape({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  return <ThemeContext.Provider value={{...theme, shape: {...theme.shape, extraSmall: 7, medium: 17}}}>{children}</ThemeContext.Provider>;
}
/** The corners come from the theme's `shape` (`extraSmall` plain and actions, `medium` rich), not from the static tokens. */
export const ThemeShape: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <OddShape>
      <Tooltip id="tip-plain">Add to favorites</Tooltip>
      <Tooltip id="tip-rich" variant="rich" subhead="Favorites" actions={[{label: 'Learn more'}]}>Saved items appear in your library.</Tooltip>
    </OddShape>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const radius = (el: Element) => getComputedStyle(el).borderTopLeftRadius;
    await expect(radius(c.getByRole('tooltip').firstElementChild!)).toBe('7px');
    await expect(radius(c.getByRole('dialog').firstElementChild!)).toBe('17px');
    await expect(radius(c.getByRole('button', {name: 'Learn more'}))).toBe('7px');
  },
};

function LeavingDemo() {
  const {open, tooltipId, triggerProps, contentProps} = useTooltipTrigger();
  const [saved, setSaved] = React.useState(0);
  return (
    <View style={{alignItems: 'flex-start', gap: 8, padding: 48}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Favorite" style={{padding: 12}} {...triggerProps}>
        <ThemedText>Favorite</ThemedText>
      </Pressable>
      <Tooltip variant="rich" subhead="Favorites" placement="bottom" open={open} id={tooltipId} {...contentProps} actions={[{label: 'Save', onPress: () => setSaved((n) => n + 1)}]}>
        Saved items appear in your library.
      </Tooltip>
      <ThemedText>{`saved: ${saved}`}</ThemedText>
    </View>
  );
}
/**
 * A rich tooltip on its way out (held half way, see `holdExit`) runs no action, by pointer or keyboard. It still feels
 * the pointer: one that crosses the gap from the trigger and arrives while the tooltip leaves opens it again, and then
 * its action works.
 */
export const LeavingIsInert: Story = {
  parameters: {controls: {disable: true}},
  render: () => <LeavingDemo />,
  play: async ({canvasElement, step}) => {
    const c = within(canvasElement);
    const trigger = c.getByRole('button', {name: 'Favorite'});
    await userEvent.hover(trigger);
    const action = await c.findByRole('button', {name: 'Save'});
    const hit = () => {
      const r = action.getBoundingClientRect();
      return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)!;
    };
    await expect(action.contains(hit())).toBe(true);
    const hold = holdExit(Animated);
    try {
      await userEvent.unhover(trigger);
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await step('leaving, the action is out of reach and does nothing', async () => {
        await expect(action).toBeInTheDocument();
        await waitFor(() => expect(action.contains(hit())).toBe(false));
        action.click();
        await expect(c.getByText('saved: 0')).toBeInTheDocument();
        await expect(action).toHaveAttribute('tabindex', '-1');
      });
      await step('the pointer that arrives now opens it again', async () => {
        const under = hit(); // what the browser reports the pointer over
        await expect(c.getByRole('dialog', {name: 'Favorites'}).contains(under)).toBe(true);
        await userEvent.hover(under);
        await waitFor(() => expect(action.contains(hit())).toBe(true));
        await userEvent.click(action);
        await waitFor(() => expect(c.getByText('saved: 1')).toBeInTheDocument());
      });
    } finally {
      hold.restore();
    }
  },
};

/** A rich tooltip with no subhead takes its name from `accessibilityLabel`. */
export const NamedWithoutSubhead: Story = {
  args: {variant: 'rich', open: true, subhead: undefined, accessibilityLabel: 'Sales tax', children: 'Tax is calculated on the net total.'},
  play: async ({canvasElement}) => {
    await expect(canvasElement.querySelector('[role="dialog"]')).toHaveAccessibleName('Sales tax');
  },
};

/** Web: each action of a rich tooltip shows hover, keyboard focus with the ring, and pressed (light and dark). */
export const ActionStateLayers: Story = {
  args: {variant: 'rich', subhead: 'Favorites', children: 'Saved items appear in your library.', actions: [{label: 'Learn more'}, {label: 'Turn off'}]},
  render: (args) => <View style={{padding: 48, alignItems: 'flex-start'}}><Tooltip {...args} open onDismiss={() => {}} /></View>,
  play: async ({canvas}) => {
    for (const name of ['Learn more', 'Turn off']) await expectStateLayers(await canvas.findByRole('button', {name}));
  },
};
export const ActionStateLayersDark: Story = {...ActionStateLayers, globals: {mode: 'dark'}};
