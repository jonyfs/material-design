import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {View} from '../../rn';
import {radiiOf, whilePressed} from '../../testing/buttonShape';
import {ButtonGroup} from './ButtonGroup';
import {ToggleButton} from './ToggleButton';
import {Button} from '../buttons/Button';
import {IconButton} from '../buttons/IconButton';
import {Dialog} from '../collections/Dialog';
import {Tooltip} from '../collections/Tooltip';
import {BottomSheet} from '../sheets/BottomSheet';
import {SideSheet} from '../sheets/SideSheet';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/ButtonGroup',
  tags: ['autodocs'],
  component: ButtonGroup,
  args: {connected: false},
  argTypes: {connected: {control: 'boolean'}, size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']}},
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="tonal">Day</Button>
      <Button variant="tonal">Week</Button>
      <Button variant="tonal">Month</Button>
    </ButtonGroup>
  ),
} satisfies Meta<typeof ButtonGroup>;

export default meta;
type Story = StoryObj<typeof meta>;
type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];

/** The corners of a 40dp button, clockwise from the top left: 20dp outside, 8dp where it meets a neighbour. */
const LEFT = [20, 8, 8, 20];
const RIGHT = [8, 20, 20, 8];
const INNER = [8, 8, 8, 8];
const ALONE = [20, 20, 20, 20];

async function expectCorners(canvas: Canvas, corners: Record<string, number[]>) {
  for (const [name, radii] of Object.entries(corners)) {
    const button = await canvas.findByRole('button', {name});
    await waitFor(() => expect(radiiOf(button), name).toEqual(radii));
  }
}

/** Buttons that are not connected keep their own shape. */
export const Default: Story = {
  play: async ({canvas}) => { await expectCorners(canvas, {Day: [9999, 9999, 9999, 9999]}); },
};

/** Connected: full corners at the two ends, small ones in between, 2dp apart (#354). */
export const Connected: Story = {
  args: {connected: true},
  play: async ({canvas}) => {
    await expectCorners(canvas, {Day: LEFT, Week: INNER, Month: RIGHT});
    const [day, week] = ['Day', 'Week'].map((name) => canvas.getByRole('button', {name}).getBoundingClientRect());
    await expect(week!.left - day!.right).toBeCloseTo(2, 0);
  },
};

export const Mixed: Story = {
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="filled">Save</Button>
      <Button variant="outlined">Cancel</Button>
    </ButtonGroup>
  ),
};

/** `size` reaches every button that names none; one that does keeps its own. */
export const Sized: Story = {
  args: {connected: true, size: 'm'},
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="tonal">Day</Button>
      <ToggleButton variant="tonal">Week</ToggleButton>
      <Button variant="tonal" size="l">Own size</Button>
    </ButtonGroup>
  ),
  play: async ({canvas}) => {
    const label = (name: string) => getComputedStyle(canvas.getByText(name)).fontSize;
    await canvas.findByRole('button', {name: 'Day'});
    await expect([label('Day'), label('Week'), label('Own size')]).toEqual(['16px', '16px', '24px']);
    await expectCorners(canvas, {Day: [28, 8, 8, 28]});
  },
};

/** Children from an array, null and false ones, and fragments: only what renders counts as an end. */
export const MappedAndEmptyChildren: Story = {
  args: {connected: true},
  render: (args) => (
    <ButtonGroup {...args}>
      {null}
      {['No tip', '10%', '15%'].map((label) => <Button key={label} variant="outlined">{label}</Button>)}
      <>
        <Button variant="outlined">20%</Button>
        {false}
      </>
      {undefined}
    </ButtonGroup>
  ),
  play: async ({canvas}) => { await expectCorners(canvas, {'No tip': LEFT, '10%': INNER, '15%': INNER, '20%': RIGHT}); },
};

/** One button is both ends. */
export const SingleChild: Story = {
  args: {connected: true},
  render: (args) => <ButtonGroup {...args}><Button variant="tonal">Only</Button></ButtonGroup>,
  play: async ({canvas}) => { await expectCorners(canvas, {Only: ALONE}); },
};

/** Right to left, the first button is on the right and so is its full side. */
export const Rtl: Story = {
  args: {connected: true},
  decorators: [(Story) => <View {...({dir: 'rtl'} as object)}><Story /></View>],
  play: async ({canvas}) => {
    await expectCorners(canvas, {Day: RIGHT, Week: INNER, Month: LEFT});
    const x = (name: string) => canvas.getByRole('button', {name}).getBoundingClientRect().left;
    await expect(x('Day')).toBeGreaterThan(x('Month'));
  },
};

const Resizable: NonNullable<Story['render']> = (args) => {
  const [narrow, setNarrow] = React.useState(true);
  return (
    <View style={{gap: 16, alignItems: 'flex-start'}}>
      <View style={{width: narrow ? 200 : 600}}>
        <ButtonGroup {...args}>
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday'].map((day) => <Button key={day} variant="tonal">{day}</Button>)}
        </ButtonGroup>
      </View>
      <Button onPress={() => setNarrow((n) => !n)}>Resize</Button>
    </View>
  );
};

/** A row that does not fit wraps inside its container, and every line gets its own full ends, also after a resize. */
export const Wraps: Story = {
  args: {connected: true},
  render: Resizable,
  play: async ({canvas, userEvent}) => {
    const wrapped = {Monday: LEFT, Tuesday: RIGHT, Wednesday: ALONE, Thursday: ALONE};
    await expectCorners(canvas, wrapped);
    await userEvent.click(canvas.getByRole('button', {name: 'Resize'}));
    await expectCorners(canvas, {Monday: LEFT, Tuesday: INNER, Wednesday: INNER, Thursday: RIGHT});
    await userEvent.click(canvas.getByRole('button', {name: 'Resize'}));
    await expectCorners(canvas, wrapped);
  },
};

/** A press tightens the inner corners to 4dp and leaves the outline of the group alone, and a selected toggle is full on
 *  every side: the shape stays a cue. Both are the M3 connected group tokens. */
export const PressedAndSelected: Story = {
  args: {connected: true, size: 's'},
  render: (args) => (
    <ButtonGroup {...args}>
      <Button variant="tonal">Press</Button>
      <ToggleButton variant="tonal" selected>On</ToggleButton>
      <ToggleButton variant="tonal">Off</ToggleButton>
    </ButtonGroup>
  ),
  play: async ({canvas}) => {
    await expectCorners(canvas, {Press: LEFT, On: ALONE, Off: RIGHT});
    const button = canvas.getByRole('button', {name: 'Press'});
    await whilePressed(button, async () => { await waitFor(() => expect(radiiOf(button)).toEqual([20, 4, 4, 20])); });
  },
};

/** A button inside a wrapper is reached, the caller's own corners win, and a child that is not a Button keeps its look. */
export const OtherChildren: Story = {
  args: {connected: true, size: 'm'},
  render: (args) => (
    <ButtonGroup {...args}>
      <View><Button variant="tonal">Wrapped</Button></View>
      <Button variant="tonal" style={{borderRadius: 2}}>Own corners</Button>
      <IconButton variant="tonal" icon={<Icon name="more_vert" />} accessibilityLabel="More" />
    </ButtonGroup>
  ),
  play: async ({canvas}) => {
    await expectCorners(canvas, {Wrapped: [28, 8, 8, 28], 'Own corners': [2, 2, 2, 2]});
    await expect(canvas.getByRole('button', {name: 'More'}).offsetWidth).toBe(40);
  },
};

const SURFACES = {
  dialog: (content: React.ReactNode) => <Dialog open headline="Delete?" actions={content}>It cannot be undone.</Dialog>,
  'side sheet': (content: React.ReactNode) => <SideSheet open headline="Filters" actions={content} />,
  'bottom sheet': (content: React.ReactNode) => <BottomSheet open accessibilityLabel="Options">{content}</BottomSheet>,
  tooltip: (content: React.ReactNode) => <Tooltip open variant="rich">{content}</Tooltip>,
};

/** A surface rendered next to its trigger inside the group is not part of the row: its buttons keep their own size and corners. */
export const SurfaceInsideAnItem: Story = {
  args: {connected: true, size: 'l'},
  parameters: {a11y: {config: {rules: [{id: 'aria-dialog-name', enabled: false}]}}}, // the surfaces are only here for the shape of their buttons
  render: (args) => (
    <View style={{gap: 16}}>
      {Object.entries(SURFACES).map(([name, surface]) => (
        <View key={name} style={{height: 320, width: 480}}>
          <ButtonGroup {...args}>
            <View><Button variant="tonal">{`Open ${name}`}</Button>{surface(<Button variant="text">{`In ${name}`}</Button>)}</View>
            <Button variant="tonal">Next</Button>
          </ButtonGroup>
        </View>
      ))}
    </View>
  ),
  play: async ({canvas}) => {
    const found: Record<string, unknown> = {};
    for (const name of Object.keys(SURFACES)) {
      const label = await canvas.findByText(`In ${name}`);
      found[name] = [getComputedStyle(label).fontSize, ...radiiOf(label.closest('[role="button"]')!)];
    }
    await expect(found).toEqual(Object.fromEntries(Object.keys(SURFACES).map((name) => [name, ['14px', 9999, 9999, 9999, 9999]])));
  },
};
