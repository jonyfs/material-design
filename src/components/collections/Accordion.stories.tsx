import React from 'react';
import {expect, waitFor, within} from 'storybook/test';
import {Animated, Easing, View} from '../../rn';
import {Button} from '../buttons/Button';
import {easing} from '../../theme/easing.js';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Accordion} from './Accordion';
import {ThemedText} from './StoryText';

const items = [
  {key: 'a', title: 'Shipping', supporting: '2 to 5 business days', content: <ThemedText>Orders ship within one business day.</ThemedText>},
  {key: 'b', title: 'Returns', content: <ThemedText>Return any item within 30 days.</ThemedText>},
  {key: 'c', title: 'Warranty', content: <ThemedText>One year limited warranty.</ThemedText>},
  {key: 'd', title: 'Disabled section', content: <ThemedText>Not reachable.</ThemedText>, disabled: true},
];

const meta = {
  title: 'Collections/Accordion',
  tags: ['autodocs'],
  component: Accordion,
  args: {items, variant: 'divided', multiple: false},
  argTypes: {
    variant: {control: 'select', options: ['divided', 'separated']},
    multiple: {control: 'boolean'},
  },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Separated: Story = {args: {variant: 'separated'}};
export const Multiple: Story = {args: {multiple: true, defaultOpen: ['a', 'b']}};
export const Controlled: Story = {
  render: (args) => {
    const [open, setOpen] = React.useState<string[]>(['b']);
    return <Accordion {...args} open={open} onChange={setOpen} />;
  },
};
export const LongText: Story = {
  args: {items: [{key: 'x', title: 'How do I change the email address that receives billing notifications?', supporting: 'Applies to every workspace you own', content: 'Open billing settings, choose the notifications tab and select a new address. We send a confirmation link to the new address, and the change takes effect once you open it.'}], defaultOpen: ['x']},
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[aria-expanded]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[aria-expanded]')[0]);
  },
};

/* A disabled header follows the M3 tones with no root opacity (#210): the text and the chevron are on-surface, each faded once to 38%. */
export const DisabledHeader: Story = {
  args: {items: [{key: 'd', title: 'Disabled section', supporting: 'Unavailable', content: 'Not reachable.', disabled: true}]},
  decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const head = await within(canvasElement).findByRole('button', {name: /Disabled section/});
    await expectDisabledTones(head, {content: 2});
    for (const text of ['Disabled section', 'Unavailable', 'expand_more']) {
      await expect(getComputedStyle(within(head).getByText(text)).color).toBe(toneOf(canvasElement, 'onSurface'));
    }
  },
};

/** Counts and records `Animated.timing`, which the chevron runs on. */
function recordTimings() {
  const animated = Animated as any;
  const original = animated.timing;
  const configs: any[] = [];
  animated.timing = (value: unknown, config: any) => { configs.push(config); return original(value, config); };
  return {configs, restore: () => { animated.timing = original; }};
}
const chevronOf = (head: HTMLElement) => within(head).getByText('expand_more').parentElement as HTMLElement;
const turned = (head: HTMLElement) => Math.round(new DOMMatrix(getComputedStyle(chevronOf(head)).transform).a) === -1;

/** The chevron turns on the theme's duration and the standard easing curve. */
export const ChevronMotion: Story = {
  tags: ['!autodocs'],
  globals: {motion: 'full'},
  decorators: [(Story) => {
    const theme = useTheme();
    const duration = {...theme.motion.duration, short4: 321};
    return <ThemeContext.Provider value={{...theme, motion: {...theme.motion, duration}}}><Story /></ThemeContext.Provider>;
  }],
  play: async ({canvasElement}) => {
    const head = await within(canvasElement).findByRole('button', {name: /Returns/});
    const probe = recordTimings();
    try {
      head.click();
      await waitFor(() => expect(turned(head)).toBe(true));
      const turns = probe.configs.filter((c) => c.duration === 321); // the panel's fade is timed apart
      await expect(turns).toHaveLength(1);
      const standard = easing('standard', Easing);
      for (const t of [0.2, 0.5, 0.8]) await expect(turns[0].easing(t)).toBeCloseTo(standard(t), 5);
    } finally {
      probe.restore();
    }
  },
};

/** Reduced motion: turning is spatial, so the chevron is at its end with no animation. */
export const ChevronReducedMotion: Story = {
  globals: {motion: 'reduced'},
  decorators: [(Story) => {
    const theme = useTheme();
    const duration = {...theme.motion.duration, short4: 321};
    return <ThemeContext.Provider value={{...theme, motion: {...theme.motion, duration}}}><Story /></ThemeContext.Provider>;
  }],
  play: async ({canvasElement}) => {
    const head = await within(canvasElement).findByRole('button', {name: /Returns/});
    const probe = recordTimings();
    try {
      head.click();
      await waitFor(() => expect(turned(head)).toBe(true));
      await expect(probe.configs.filter((c) => c.duration === 321)).toHaveLength(0);
    } finally {
      probe.restore();
    }
  },
};

/** Parks every `Animated.timing` at `at` of its way, so a fade can be looked at half way. */
function holdTimings(at: number) {
  const animated = Animated as any;
  const original = animated.timing;
  const held: (() => void)[] = [];
  animated.timing = (value: any, config: any) => ({
    start: (done?: (r: {finished: boolean}) => void) => {
      value.setValue(at * config.toValue);
      held.push(() => { value.setValue(config.toValue); done?.({finished: true}); });
    },
    stop: () => {},
    reset: () => {},
  });
  return {release: () => { for (const f of held.splice(0)) f(); }, restore: () => { animated.timing = original; }};
}
const panelOf = (head: HTMLElement) => document.getElementById(head.getAttribute('aria-controls')!)!;
const look = (el: HTMLElement) => {
  const css = getComputedStyle(el);
  return {opacity: css.opacity, y: new DOMMatrix(css.transform).m42};
};
const RESTING = {opacity: '1', y: 0};

/** A panel the user opens fades in while it comes down 6dp from its header. */
export const PanelFadesIn: Story = {
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const head = await within(canvasElement).findByRole('button', {name: /Returns/});
    const hold = holdTimings(0.5);
    try {
      head.click();
      await waitFor(() => expect(look(panelOf(head))).toEqual({opacity: '0.5', y: -3}));
      hold.release();
      await waitFor(() => expect(look(panelOf(head))).toEqual(RESTING));
    } finally {
      hold.restore();
    }
  },
};

/** Reduced motion keeps the fade and drops the movement. */
export const PanelFadeReducedMotion: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const head = await within(canvasElement).findByRole('button', {name: /Returns/});
    const hold = holdTimings(0.5);
    try {
      head.click();
      await waitFor(() => expect(look(panelOf(head))).toEqual({opacity: '0.5', y: 0}));
      hold.release();
      await waitFor(() => expect(look(panelOf(head))).toEqual(RESTING));
    } finally {
      hold.restore();
    }
  },
};

/* The Accordion mounts from a button, so its first render happens while the timings are held. */
function MountedLater({args}: {args: React.ComponentProps<typeof Accordion>}) {
  const [shown, setShown] = React.useState(false);
  return (
    <View>
      <Button variant="text" onPress={() => setShown(true)}>Show sections</Button>
      {shown ? <Accordion {...args} defaultOpen={['a']} /> : null}
    </View>
  );
}
/** A panel open on the first render is just there. */
export const PanelOpenOnMount: Story = {
  globals: {motion: 'full'},
  render: (args) => <MountedLater args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const show = await canvas.findByRole('button', {name: 'Show sections'});
    const hold = holdTimings(0.5);
    try {
      show.click();
      const shipping = await canvas.findByRole('button', {name: /Shipping/});
      await expect(look(panelOf(shipping))).toEqual(RESTING);
    } finally {
      hold.restore();
    }
  },
};

function OpenedByParent({args}: {args: React.ComponentProps<typeof Accordion>}) {
  const [open, setOpen] = React.useState<string[]>(['a']);
  return (
    <View>
      <Button variant="text" onPress={() => setOpen(['b'])}>Show returns</Button>
      <Button variant="text" onPress={() => setOpen(['a'])}>Show shipping</Button>
      <Accordion {...args} open={open} onChange={setOpen} />
    </View>
  );
}
/** A panel the parent opens through `open` fades like one the user opens, also one that was open at mount. */
export const PanelOpenedByParent: Story = {
  globals: {motion: 'full'},
  render: (args) => <OpenedByParent args={args} />,
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const shipping = await canvas.findByRole('button', {name: /Shipping/});
    const returns = canvas.getByRole('button', {name: /Returns/});
    const hold = holdTimings(0.5);
    const fadesIn = async (head: HTMLElement) => {
      await waitFor(() => expect(look(panelOf(head))).toEqual({opacity: '0.5', y: -3}));
      hold.release();
      await waitFor(() => expect(look(panelOf(head))).toEqual(RESTING));
    };
    try {
      await step('opened by the parent', async () => {
        canvas.getByRole('button', {name: 'Show returns'}).click();
        await fadesIn(returns);
      });
      await step('open at mount, closed since, reopened by the parent', async () => {
        await waitFor(() => expect(panelOf(shipping)).toBeNull());
        canvas.getByRole('button', {name: 'Show shipping'}).click();
        await fadesIn(shipping);
      });
    } finally {
      hold.restore();
    }
  },
};

/** Reduced motion keeps only the fade for a panel the parent opens too. */
export const PanelOpenedByParentReducedMotion: Story = {
  globals: {motion: 'reduced'},
  render: (args) => <OpenedByParent args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const returns = await canvas.findByRole('button', {name: /Returns/});
    const hold = holdTimings(0.5);
    try {
      canvas.getByRole('button', {name: 'Show returns'}).click();
      await waitFor(() => expect(look(panelOf(returns))).toEqual({opacity: '0.5', y: 0}));
      hold.release(); // axe reads the text after play: leave it at full opacity
      await waitFor(() => expect(look(panelOf(returns))).toEqual(RESTING));
    } finally {
      hold.restore();
    }
  },
};

/* Ignores the presses, then accepts both at once. */
function AcceptedLater({args}: {args: React.ComponentProps<typeof Accordion>}) {
  const [open, setOpen] = React.useState<string[]>([]);
  return (
    <View>
      <Button variant="text" onPress={() => setOpen(['a', 'b'])}>Accept</Button>
      <Accordion {...args} multiple open={open} />
    </View>
  );
}
/** Two presses accepted together, later: both panels fade. */
export const PanelsAcceptedLater: Story = {
  globals: {motion: 'full'},
  render: (args) => <AcceptedLater args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const shipping = await canvas.findByRole('button', {name: /Shipping/});
    const returns = canvas.getByRole('button', {name: /Returns/});
    const hold = holdTimings(0.5);
    try {
      shipping.click();
      returns.click();
      canvas.getByRole('button', {name: 'Accept'}).click();
      for (const head of [shipping, returns]) await waitFor(() => expect(look(panelOf(head)).opacity).toBe('0.5'));
      hold.release();
      for (const head of [shipping, returns]) await waitFor(() => expect(look(panelOf(head))).toEqual(RESTING));
    } finally {
      hold.restore();
    }
  },
};

function AddedOpen({args}: {args: React.ComponentProps<typeof Accordion>}) {
  const [count, setCount] = React.useState(1);
  return (
    <View>
      <Button variant="text" onPress={() => setCount(2)}>Load more</Button>
      <Accordion {...args} multiple items={items.slice(0, count)} defaultOpen={['b']} />
    </View>
  );
}
/** An item that arrives already open was never closed, so it does not fade. */
export const PanelItemAddedOpen: Story = {
  globals: {motion: 'full'},
  render: (args) => <AddedOpen args={args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const more = await canvas.findByRole('button', {name: 'Load more'});
    const hold = holdTimings(0.5);
    try {
      more.click();
      const returns = await canvas.findByRole('button', {name: /Returns/});
      await expect(look(panelOf(returns))).toEqual(RESTING);
    } finally {
      hold.restore();
    }
  },
};


/** StrictMode runs every effect twice: a panel open at mount is still just there, and a later one still ends at rest. */
export const PanelFadesInStrictMode: Story = {
  globals: {motion: 'full'},
  render: (args) => <React.StrictMode><MountedLater args={args} /></React.StrictMode>,
  play: async ({canvas}) => {
    const show = await canvas.findByRole('button', {name: 'Show sections'});
    const hold = holdTimings(0.5);
    try {
      show.click();
      const shipping = await canvas.findByRole('button', {name: /Shipping/});
      await expect(look(panelOf(shipping))).toEqual(RESTING);
      const returns = canvas.getByRole('button', {name: /Returns/});
      returns.click();
      await waitFor(() => expect(look(panelOf(returns)).opacity).toBe('0.5'));
      hold.release();
      await waitFor(() => expect(look(panelOf(returns))).toEqual(RESTING));
    } finally {
      hold.restore();
    }
  },
};

function Rearranged({args}: {args: React.ComponentProps<typeof Accordion>}) {
  const [list, setList] = React.useState(items.slice(0, 2));
  return (
    <View>
      <Button variant="text" onPress={() => setList([items[1]!, items[0]!])}>Reverse</Button>
      <Button variant="text" onPress={() => setList([items[1]!])}>Remove shipping</Button>
      <Button variant="text" onPress={() => setList(items.slice(0, 2))}>Restore shipping</Button>
      <Accordion {...args} items={list} defaultOpen={['a']} />
    </View>
  );
}
/** An open panel does not fade again when its item moves, or when it is removed and comes back still open. */
export const PanelKeptThroughReorderAndReAdd: Story = {
  globals: {motion: 'full'},
  render: (args) => <Rearranged args={args} />,
  play: async ({canvas}) => {
    const shipping = () => canvas.getByRole('button', {name: /Shipping/});
    await canvas.findByRole('button', {name: /Shipping/});
    const hold = holdTimings(0.5);
    try {
      canvas.getByRole('button', {name: 'Reverse'}).click();
      await waitFor(() => expect(canvas.getAllByRole('button', {name: /Shipping|Returns/})[0]).toBe(canvas.getByRole('button', {name: /Returns/})));
      await expect(look(panelOf(shipping()))).toEqual(RESTING);
      canvas.getByRole('button', {name: 'Remove shipping'}).click();
      await waitFor(() => expect(canvas.queryByRole('button', {name: /^Shipping/})).toBeNull());
      canvas.getByRole('button', {name: 'Restore shipping'}).click();
      await waitFor(() => expect(canvas.queryByRole('button', {name: /^Shipping/})).not.toBeNull());
      await expect(look(panelOf(shipping()))).toEqual(RESTING);
    } finally {
      hold.restore();
    }
  },
};
