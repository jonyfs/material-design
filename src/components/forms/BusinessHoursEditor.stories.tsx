import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {BusinessHoursEditor, type DayHours} from './BusinessHoursEditor';
import {Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {expect, within} from 'storybook/test';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';

const day = (open: boolean, intervals = [{start: '09:00', end: '18:00'}]): DayHours => ({open, intervals});
const week: DayHours[] = [day(true), day(true), day(true), day(true), day(true), day(true, [{start: '10:00', end: '14:00'}]), day(false, [])];

const meta = {
  title: 'Forms/BusinessHoursEditor',
  tags: ['autodocs'],
  component: BusinessHoursEditor,
  args: {value: week, disabled: false},
  argTypes: {disabled: {control: 'boolean'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <BusinessHoursEditor {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof BusinessHoursEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const WithBreak: Story = {
  args: {value: [day(true, [{start: '09:00', end: '12:00'}, {start: '13:00', end: '18:00'}]), ...week.slice(1)]},
};
export const InvalidIntervals: Story = {
  args: {value: [day(true, [{start: '18:00', end: '09:00'}]), day(true, [{start: '09:00', end: '12:00'}, {start: '11:00', end: '15:00'}]), ...week.slice(2)]},
};
/** Web: each interval's error is linked to both of its time boxes with aria-describedby, so it is read on focus (#234). */
export const InvalidDescribed: Story = {
  args: {value: [day(true, [{start: '18:00', end: '09:00'}]), ...week.slice(1)]},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const name of ['Monday interval 1 start', 'Monday interval 1 end']) {
      const id = (await c.findByRole('textbox', {name})).getAttribute('aria-describedby');
      await expect(id).toBeTruthy();
      await expect(canvasElement.ownerDocument.getElementById(id!)?.textContent).toBe('Ends before it starts');
    }
    /* A valid interval points at nothing. */
    await expect(c.getByRole('textbox', {name: 'Tuesday interval 1 start'})).not.toHaveAttribute('aria-describedby');
  },
};
export const CustomLabels: Story = {
  args: {
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    labels: {
      closed: 'Day off',
      addBreak: 'Add a pause',
      copy: 'Apply to Monday to Friday',
      endsBefore: 'End time is before start time',
      overlaps: 'Overlaps another interval',
      invalid: 'Enter a time as HH:MM',
    },
  },
};
export const ReadOnly: Story = {args: {disabled: true}};

/** A time box answers presses over 48dp tall at normal text size, via the web-only wrapper. */
export const HitTarget: Story = {
  decorators: [(Story) => <TextScaleContext.Provider value={1}><Story /></TextScaleContext.Provider>],
  play: async ({canvasElement}) => {
    expectHitTarget(await within(canvasElement).findByLabelText('Monday interval 1 start'), {height: 48, width: 48});
  },
};

/** At 200% text the "Add break" button reaches at most 6dp up (its `maxSlop`), so it leaves the time box its 2dp below
 * and the box measures the full 48dp. */
export const HitTarget200: Story = {
  decorators: [(Story) => <TextScaleContext.Provider value={2}><Story /></TextScaleContext.Provider>],
  play: async ({canvasElement}) => {
    expectHitTarget(await within(canvasElement).findByLabelText('Monday interval 1 start'), {height: 48, width: 48});
  },
};

/** Both links under a day ("Add break", "Copy to weekdays") cap their reach upward at 6dp (the 8dp gap minus the 2dp the
 * time boxes above use) while the bottom stays free. */
export const LinksCapTopReach: Story = {
  decorators: [(Story) => <TextScaleContext.Provider value={2}><Story /></TextScaleContext.Provider>],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const name of ['Add break', 'Copy to weekdays']) {
      const m = expectHitTarget((await c.findAllByRole('button', {name}))[0], {height: 40, width: 48});
      await expect(m.reach.top).toBeGreaterThanOrEqual(5);
      await expect(m.reach.top).toBeLessThanOrEqual(7);
    }
  },
};

/** The caret of a time box is primary, and the error colour on an invalid interval (#79). */
export const CaretColor: Story = {
  tags: ['!autodocs'],
  args: {value: [day(true, [{start: '18:00', end: '09:00'}]), day(true, [{start: '09:00', end: '12:00'}]), ...week.slice(2)]},
  decorators: [(Story) => <><Story /><CaretProbes /></>],
  play: async ({canvasElement}) => {
    const inputs = canvasElement.querySelectorAll('input');
    const tone = (id: string) => getComputedStyle(within(canvasElement).getByTestId(id)).color;
    await expect(getComputedStyle(inputs[0]!).caretColor).toBe(tone('caret-error'));
    await expect(getComputedStyle(inputs[2]!).caretColor).toBe(tone('caret-primary'));
  },
};

function CaretProbes() {
  const {colors} = useTheme();
  return <>{(['primary', 'error'] as const).map((c) => <Text key={c} testID={`caret-${c}`} style={{color: colors[c]}} />)}</>;
}
