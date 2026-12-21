import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {Animated, View} from '../../rn';
import {ToggleFab} from './ToggleFab';
import {Fab} from './Fab';
import {Icon} from '../core/Icon';
import {narrowRtl} from '../navigation/storyFrames';
import {motion, shape} from '../../theme/tokens.js';
import {toRNSpring} from '../../theme/spring.js';
import {expectStateLayers} from '../../testing/expectStateLayer';

const meta = {
  title: 'Buttons/ToggleFab',
  tags: ['autodocs'],
  component: ToggleFab,
  args: {expanded: false, label: 'Create', size: 'medium', controlsMenu: true, icon: <Icon name="add" />},
  argTypes: {
    expanded: {control: 'boolean'},
    size: {control: 'select', options: ['medium', 'large']},
    controlsMenu: {control: 'boolean'},
    label: {control: 'text'},
    onExpandedChange: {action: 'expandedChange'},
  },
} satisfies Meta<typeof ToggleFab>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Takes `expanded` from the control and flips it on press; a later control change wins. */
function Live(args: React.ComponentProps<typeof ToggleFab>) {
  const [open, setOpen] = React.useState(!!args.expanded);
  React.useEffect(() => setOpen(!!args.expanded), [args.expanded]);
  return <ToggleFab {...args} expanded={open} onExpandedChange={(v) => { setOpen(v); args.onExpandedChange?.(v); }} />;
}

export const Default: Story = {render: (args) => <Live {...args} />};
export const Expanded: Story = {args: {expanded: true}, render: (args) => <Live {...args} />};
export const Large: Story = {args: {size: 'large'}, render: (args) => <Live {...args} />};
export const WithCloseIcon: Story = {args: {expandedIcon: <Icon name="close" />}, render: (args) => <Live {...args} />};
export const NarrowRtl: Story = {decorators: [narrowRtl], render: (args) => <Live {...args} />};

/** The toggle drives the same flag that shows the actions above it. */
export const WithActions: Story = {
  render: (args) => {
    const [open, setOpen] = React.useState(false);
    return (
      <View style={{alignItems: 'flex-end', gap: 12}}>
        {open ? (
          <>
            <Fab variant="secondary" label="New note" icon={<Icon name="edit_note" />} />
            <Fab variant="secondary" label="Add photo" icon={<Icon name="photo_camera" />} />
          </>
        ) : null}
        <ToggleFab {...args} expanded={open} onExpandedChange={setOpen} />
      </View>
    );
  },
};

const container = (host: HTMLElement) => host.firstElementChild as HTMLElement;
const radiusOf = (el: Element) => parseFloat(getComputedStyle(el).borderTopLeftRadius);

/** Hover, press and keyboard focus show on the button, shaped like its container at rest and expanded. */
export const StateLayers: Story = {
  render: (args) => (
    <View style={{gap: 24, padding: 16, alignItems: 'flex-start'}}>
      <ToggleFab {...args} label="Closed" />
      <ToggleFab {...args} label="Open" expanded />
      <ToggleFab {...args} label="Closed large" size="large" />
    </View>
  ),
  play: async ({canvas}) => {
    for (const [name, radius] of [['Closed', shape.large], ['Open', 28], ['Closed large', shape.extraLarge]] as const) {
      const host = canvas.getByRole('button', {name});
      await expect(radiusOf(container(host))).toBe(radius);
      await expectStateLayers(host, {radius});
    }
  },
};

/** Presses the button and returns the springs that started, by target value. */
async function springsOnPress(host: HTMLElement, click: (el: HTMLElement) => Promise<void>) {
  const animated = Animated as any;
  const original = animated.spring;
  const started: any[] = [];
  animated.spring = (value: any, config: any) => { started.push(config); return original(value, config); };
  try {
    await click(host);
    await waitFor(() => expect(host).toHaveAttribute('aria-expanded', 'true'));
    await waitFor(() => expect(radiusOf(container(host))).toBe(28));
  } finally {
    animated.spring = original;
  }
  return started.map(({stiffness, damping}) => ({stiffness, damping}));
}
const token = (t: {damping: number; stiffness: number; mass: number}) => {
  const {stiffness, damping} = toRNSpring(t);
  return {stiffness, damping};
};
const force = (reduced: boolean) => () => {
  (globalThis as any).__mdReducedMotion = reduced;
  return () => { delete (globalThis as any).__mdReducedMotion; };
};

/** The shape and the colour each run on their theme spring, and the state layer keeps the container's radius. */
export const MorphsOnTheThemeSprings: Story = {
  beforeEach: force(false),
  render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent}) => {
    const host = canvas.getByRole('button', {name: 'Create'});
    const springs = await springsOnPress(host, (el) => userEvent.click(el));
    await expect(springs).toEqual([token(motion.spring.expressiveFastSpatial), token(motion.spring.expressiveDefaultEffects)]);
  },
};

/** Reduced motion: the shape and the glyph jump, the colour keeps its spring. */
export const ReducedMotionKeepsTheColour: Story = {
  beforeEach: force(true),
  render: (args) => <Live {...args} />,
  play: async ({canvas, userEvent}) => {
    const host = canvas.getByRole('button', {name: 'Create'});
    const springs = await springsOnPress(host, (el) => userEvent.click(el));
    await expect(springs).toEqual([token(motion.spring.expressiveDefaultEffects)]);
  },
};
