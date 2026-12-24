import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {View} from '../../rn';
import {expect, fn, userEvent} from 'storybook/test';
import {Grade} from './Grade';
import {gradeColumns, gradeRows} from './sampleData';
import {expectStateLayers} from '../../testing/expectStateLayer';

const meta = {
  title: 'Charts/Grade',
  tags: ['autodocs'],
  component: Grade,
  args: {columns: gradeColumns, rows: gradeRows, locale: 'en-US', zebra: true, sortKey: 'revenue', sortDir: 'desc', title: 'Top accounts'},
  argTypes: {
    sortDir: {control: 'select', options: ['asc', 'desc']},
    sortKey: {control: 'select', options: ['name', 'revenue', 'share', 'growth']},
    zebra: {control: 'boolean'},
    height: {control: {type: 'number', min: 100, max: 600, step: 10}},
    locale: {control: 'select', options: ['en-US', 'en-GB', 'de-DE', 'ja-JP']},
    title: {control: 'text'},
    onSort: {action: 'sort'},
    onRowPress: {action: 'rowPress'},
  },
} satisfies Meta<typeof Grade>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Plain: Story = {args: {zebra: false, sortKey: undefined}};
export const ScrollingHeight: Story = {args: {height: 140}};
export const ManyRows: Story = {args: {height: 320, rows: Array.from({length: 60}, (_, i) => ({name: `Customer ${i + 1}`, revenue: 120000 - i * 1500, share: 40 - (i % 40), growth: (i % 25) - 6}))}};
export const LongText: Story = {args: {rows: gradeRows.map((r, i) => ({...r, name: ['Enterprise subscriptions (annual)', 'Self-serve monthly plans', 'Professional services and onboarding', 'Marketplace partner commissions', 'Hardware accessories'][i]}))}};
export const Euro: Story = {args: {locale: 'de-DE', columns: gradeColumns.map(c => (c.currency ? {...c, currency: 'EUR'} : c))}};
export const Empty: Story = {args: {rows: []}};
/** Narrow container: numbers keep their full width and the grid scrolls sideways instead of cutting "$125,000" to "$125…". */
export const Narrow: Story = {render: (args) => <View style={{width: 280}}><Grade {...args} /></View>};

/** A pressable row is a table row (not a row inside a button): it takes keyboard focus and Enter opens it (#215). */
export const PressableRowKeyboard: Story = {
  args: {onRowPress: fn()},
  parameters: {a11y: {test: 'error'}},
  play: async ({canvasElement, args}) => {
    const rows = [...canvasElement.querySelectorAll<HTMLElement>('[role="row"]')];
    expect(canvasElement.querySelector('[role="button"] [role="row"]')).toBeNull();
    const first = rows[1];
    first.focus();
    expect(document.activeElement).toBe(first);
    await userEvent.keyboard('{Enter}');
    expect(args.onRowPress).toHaveBeenCalledTimes(1);
  },
};

/** Every body row is at least 48dp tall: a pressable row is a touch target, and 44 was under the M3 minimum. */
export const RowTargetSize: Story = {
  args: {onRowPress: fn()},
  play: async ({canvasElement}) => {
    const rows = [...canvasElement.querySelectorAll<HTMLElement>('[role="row"]')].slice(1);
    expect(rows.length).toBeGreaterThan(0);
    for (const r of rows) expect(r.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
  },
};

/** With no title the table still has a name, so a screen reader does not announce an unnamed table. */
export const Untitled: Story = {
  args: {title: undefined},
  play: async ({canvasElement}) => {
    const table = canvasElement.querySelector('[role="table"]');
    expect(table?.getAttribute('aria-label')).toBeTruthy();
  },
};

/** Web: a pressable row and a sortable column header show hover, keyboard focus with the ring, and pressed (light and dark). Plain columns: a tinted cell is not a state layer. */
export const PressableStateLayers: Story = {
  args: {onRowPress: fn(), onSort: fn(), columns: [{key: 'name', label: 'Account'}, {key: 'revenue', label: 'Revenue'}]},
  parameters: {a11y: {test: 'error'}},
  play: async ({canvasElement}) => {
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="row"]')[1]!);
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="columnheader"]')!);
  },
};
export const PressableStateLayersDark: Story = {...PressableStateLayers, globals: {mode: 'dark'}};
