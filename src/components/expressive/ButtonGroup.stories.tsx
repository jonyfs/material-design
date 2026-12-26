import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, waitFor} from 'storybook/test';
import {Text, View} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {radiiOf, whilePressed} from '../../testing/buttonShape';
import {hydrate} from '../../testing/hydrate';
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
  argTypes: {
    connected: {control: 'boolean'}, size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    /* The buttons of these stories have no `value`, so selection controls would change nothing. The selection stories turn them on. */
    selectionMode: {control: false}, selected: {control: false}, onChange: {control: false}, accessibilityLabel: {control: false},
  },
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
  tooltip: (content: React.ReactNode) => <Tooltip open variant="rich" subhead="Favorites">{content}</Tooltip>,
};

/** A surface rendered next to its trigger inside the group is not part of the row: its buttons keep their own size and corners. */
const inAnItem = (name: keyof typeof SURFACES): Story => ({
  args: {connected: true, size: 'l'},
  render: (args) => (
    <View style={{height: 320, width: 480}}>
      <ButtonGroup {...args}>
        <View><Button variant="tonal">{`Open ${name}`}</Button>{SURFACES[name](<Button variant="text">{`In ${name}`}</Button>)}</View>
        <Button variant="tonal">Next</Button>
      </ButtonGroup>
    </View>
  ),
  play: async ({canvas}) => {
    const label = await canvas.findByText(`In ${name}`);
    await expect([getComputedStyle(label).fontSize, ...radiiOf(label.closest('[role="button"]')!)]).toEqual(['14px', 9999, 9999, 9999, 9999]);
  },
});
export const DialogInsideAnItem: Story = inAnItem('dialog');
export const SideSheetInsideAnItem: Story = inAnItem('side sheet');
export const BottomSheetInsideAnItem: Story = inAnItem('bottom sheet');
export const TooltipInsideAnItem: Story = inAnItem('tooltip');

const Selectable: NonNullable<Story['render']> = (args) => {
  const [selected, setSelected] = React.useState<string[]>(args.selected ?? []);
  const given = (args.selected ?? []).join();
  React.useEffect(() => { setSelected(args.selected ?? []); }, [given, args.selectionMode]);
  return (
    <ButtonGroup {...args} selected={selected} onChange={(next) => { setSelected(next); args.onChange?.(next); }}>
      <ToggleButton variant="tonal" value="day">Day</ToggleButton>
      <ToggleButton variant="tonal" value="week" disabled>Week</ToggleButton>
      <View><ToggleButton variant="tonal" value="month">Month</ToggleButton></View>
      <ToggleButton variant="tonal" value="year">Year</ToggleButton>
    </ButtonGroup>
  );
};

const selectionControls: Story['argTypes'] = {
  selectionMode: {control: 'inline-radio', options: ['single', 'multiple']},
  selected: {control: 'check', options: ['day', 'week', 'month', 'year']},
};

/** One at a time: a radio group with one Tab stop, where the arrow keys move and select, past a disabled button. */
export const SingleSelect: Story = {
  args: {connected: true, size: 's', selectionMode: 'single', selected: ['month'], accessibilityLabel: 'Range', onChange: fn()},
  argTypes: selectionControls,
  render: Selectable,
  play: async ({args, canvas, userEvent}) => {
    await expect(canvas.getByRole('radiogroup', {name: 'Range'})).toBeInTheDocument();
    const radio = (name: string) => canvas.getByRole('radio', {name});
    const checked = async (name: string) => {
      for (const other of ['Day', 'Week', 'Month', 'Year']) {
        await expect(radio(other), other).toHaveAttribute('aria-checked', String(other === name));
        await expect(radio(other)).not.toHaveAttribute('aria-pressed');
      }
    };
    await checked('Month');
    await userEvent.tab();
    await expect(radio('Month')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(radio('Year')).toHaveFocus();
    await checked('Year');
    await userEvent.keyboard('{ArrowRight}');
    await expect(radio('Day')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(radio('Month'), 'the disabled button is skipped').toHaveFocus();
    await userEvent.click(radio('Month'));
    await checked('Month');
    await expect(args.onChange).toHaveBeenLastCalledWith(['month']);
    await userEvent.click(radio('Day'));
    await checked('Day');
    await userEvent.tab();
    await userEvent.tab({shift: true});
    await expect(radio('Day'), 'Tab comes back to the checked button').toHaveFocus();
    await userEvent.tab();
    await expect(document.activeElement?.getAttribute('role'), 'one Tab stop').not.toBe('radio');
  },
};

/** Nothing selected yet: the first button that is not disabled takes the Tab stop. */
export const SingleSelectEmpty: Story = {
  args: {connected: true, selectionMode: 'single', selected: [], accessibilityLabel: 'Range'},
  argTypes: selectionControls,
  render: Selectable,
  play: async ({canvas, userEvent}) => {
    await userEvent.tab();
    await expect(canvas.getByRole('radio', {name: 'Day'})).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(canvas.getByRole('radio', {name: 'Day'})).toHaveAttribute('aria-checked', 'true');
  },
};

/** Any number at once: checkboxes, each with its own Tab stop, toggled by click, Enter or Space. */
export const MultipleSelect: Story = {
  args: {connected: true, size: 's', selectionMode: 'multiple', selected: ['day'], accessibilityLabel: 'Ranges', onChange: fn()},
  argTypes: selectionControls,
  render: Selectable,
  play: async ({args, canvas, userEvent}) => {
    await expect(canvas.getByRole('group', {name: 'Ranges'})).toBeInTheDocument();
    const box = (name: string) => canvas.getByRole('checkbox', {name});
    await expect(box('Day')).toHaveAttribute('aria-checked', 'true');
    await userEvent.tab();
    await expect(box('Day')).toHaveFocus();
    await userEvent.tab();
    await expect(box('Month')).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(box('Month')).toHaveAttribute('aria-checked', 'true');
    await expect(args.onChange).toHaveBeenLastCalledWith(['day', 'month']);
    await userEvent.keyboard('{Enter}');
    await expect(box('Month')).toHaveAttribute('aria-checked', 'false');
    await userEvent.click(box('Day'));
    await expect(args.onChange).toHaveBeenLastCalledWith([]);
  },
};

/** Not a button: it has a `value` of its own, which is no business of the group's. */
function Caption({value}: {value: string}) {
  const {colors} = useTheme();
  return <Text style={{color: colors.onSurfaceVariant, alignSelf: 'center'}}>{value}</Text>;
}

/** A component of the app's own, which draws its ToggleButton and has no `value` prop. */
const Quarter = ({disabled = false}: {disabled?: boolean}) => (
  <ToggleButton variant="tonal" value="quarter" disabled={disabled}>Quarter</ToggleButton>
);

const Wrapped: NonNullable<Story['render']> = (args) => {
  const [selected, setSelected] = React.useState<string[]>(args.selected ?? []);
  const given = (args.selected ?? []).join();
  React.useEffect(() => { setSelected(args.selected ?? []); }, [given, args.selectionMode]);
  const [early, setEarly] = React.useState(false);
  const [locked, setLocked] = React.useState(false);
  return (
    <View style={{gap: 16, alignItems: 'flex-start'}}>
      <ButtonGroup {...args} selected={selected} onChange={(next) => { setSelected(next); args.onChange?.(next); }}>
        <Caption value="Total" />
        <ToggleButton variant="tonal" value="day">Day</ToggleButton>
        {/* A wrapper that shows its toggle later: the arrow keys still go in the order on screen. */}
        <View>{early ? <ToggleButton variant="tonal" value="week">Week</ToggleButton> : null}</View>
        <Quarter disabled={locked} />
        <ToggleButton variant="tonal" value="year">Year</ToggleButton>
      </ButtonGroup>
      <View style={{flexDirection: 'row', gap: 8}}>
        <Button variant="text" onPress={() => setEarly((v) => !v)}>Toggle week</Button>
        <Button variant="text" onPress={() => setLocked((v) => !v)}>Lock quarter</Button>
      </View>
    </View>
  );
};

/** A ToggleButton takes part wherever it is drawn inside the group, and nothing else does, whatever props it has. */
export const CustomWrappers: Story = {
  args: {connected: true, size: 's', selectionMode: 'single', selected: ['day'], accessibilityLabel: 'Range', onChange: fn()},
  argTypes: {selectionMode: selectionControls!.selectionMode, selected: {control: 'check', options: ['day', 'quarter', 'year']}},
  render: Wrapped,
  play: async ({args, canvas, userEvent}) => {
    const radio = (name: string) => canvas.getByRole('radio', {name});
    const arrowTo = async (key: string, name: string) => {
      await userEvent.keyboard(key);
      await expect(radio(name)).toHaveFocus();
      await expect(radio(name)).toHaveAttribute('aria-checked', 'true');
    };
    await userEvent.tab();
    await expect(radio('Day')).toHaveFocus();
    await arrowTo('{ArrowRight}', 'Quarter');
    await expect(args.onChange).toHaveBeenLastCalledWith(['quarter']);
    await arrowTo('{ArrowRight}', 'Year');
    await arrowTo('{ArrowRight}', 'Day');
    await expect(args.onChange).not.toHaveBeenCalledWith(['Total']);
    await userEvent.tab();
    await expect(document.activeElement?.getAttribute('role'), 'one Tab stop').not.toBe('radio');

    await userEvent.click(canvas.getByRole('button', {name: 'Toggle week'}));
    await userEvent.click(radio('Day'));
    await arrowTo('{ArrowRight}', 'Week');
    await arrowTo('{ArrowRight}', 'Quarter');

    await userEvent.click(canvas.getByRole('button', {name: 'Lock quarter'}));
    await userEvent.click(radio('Week'));
    await arrowTo('{ArrowRight}', 'Year');

    await userEvent.click(canvas.getByRole('button', {name: 'Toggle week'}));
    await userEvent.click(radio('Day'));
    await arrowTo('{ArrowRight}', 'Year');
  },
};

const Paired: NonNullable<Story['render']> = (args) => {
  const [selected, setSelected] = React.useState<string[]>(args.selected ?? []);
  const given = (args.selected ?? []).join();
  React.useEffect(() => { setSelected(args.selected ?? []); }, [given, args.selectionMode]);
  const [locked, setLocked] = React.useState(true);
  return (
    <View style={{gap: 16, alignItems: 'flex-start'}}>
      <ButtonGroup {...args} selected={selected} onChange={(next) => { setSelected(next); args.onChange?.(next); }}>
        <View style={{flexDirection: 'row', gap: 8}}>
          <ToggleButton variant="tonal" value="am" disabled={locked}>AM</ToggleButton>
          <ToggleButton variant="tonal" value="pm">PM</ToggleButton>
        </View>
        <ToggleButton variant="tonal" value="all">All day</ToggleButton>
      </ButtonGroup>
      <Button variant="text" onPress={() => setLocked((v) => !v)}>Lock morning</Button>
    </View>
  );
};

/** Two buttons in one child keep their order when one of them is enabled again. */
export const TwoInOneChild: Story = {
  args: {selectionMode: 'single', selected: ['pm'], accessibilityLabel: 'Time of day'},
  argTypes: {selectionMode: selectionControls!.selectionMode, selected: {control: 'check', options: ['am', 'pm', 'all']}},
  render: Paired,
  play: async ({canvas, userEvent}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Lock morning'}));
    await userEvent.click(canvas.getByRole('radio', {name: 'AM'}));
    for (const name of ['PM', 'All day', 'AM']) {
      await userEvent.keyboard('{ArrowRight}');
      await expect(canvas.getByRole('radio', {name})).toHaveFocus();
    }
  },
};

const Range = (
  <ButtonGroup selectionMode="single" selected={['week']} accessibilityLabel="Range">
    <ToggleButton variant="tonal" value="day">Day</ToggleButton>
    <View><ToggleButton variant="tonal" value="week">Week</ToggleButton></View>
    <ToggleButton variant="tonal" value="year">Year</ToggleButton>
  </ButtonGroup>
);

/** Server HTML already has one Tab stop, on the checked radio, and hydration keeps it. */
export const ServerRendered: Story = {
  parameters: {controls: {disable: true}},
  render: () => Range,
  play: async () => {
    const stops = (el: Element) => [...el.querySelectorAll('[role="radio"][tabindex="0"]')].map((r) => r.textContent);
    const page = await hydrate(Range, false, async (server: Element) => {
      await expect(server.querySelectorAll('[role="radio"]')).toHaveLength(3);
      await expect(stops(server), 'server HTML').toEqual(['Week']);
    });
    try {
      await waitFor(() => expect(stops(page.container), 'hydrated').toEqual(['Week']));
      await expect(page.errors).toEqual([]);
    } finally {
      page.unmount();
    }
  },
};
