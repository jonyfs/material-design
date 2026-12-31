import {View} from '../../rn';
import {expect, waitFor, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {WaffleChart, PictogramChart, SunburstChart, MarimekkoChart, RadialBarChart} from './WaffleChart';
import {waffleSlices, pictogramRows, hierarchy, marimekkoColumns, radialBarRows} from './sampleData';

const meta = {
  title: 'Charts/WaffleChart',
  tags: ['autodocs'],
  component: WaffleChart,
  args: {slices: waffleSlices, columns: 10, rows: 10, cell: 14, gap: 3, unit: '%', title: 'Task status'},
  argTypes: {
    columns: {control: {type: 'number', min: 2, max: 30, step: 1}},
    rows: {control: {type: 'number', min: 2, max: 30, step: 1}},
    cell: {control: {type: 'number', min: 6, max: 40, step: 1}},
    gap: {control: {type: 'number', min: 0, max: 12, step: 1}},
    unit: {control: 'text'},
    title: {control: 'text'},
  },
} satisfies Meta<typeof WaffleChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Wide: Story = {args: {columns: 20, rows: 5}};
export const LongLabels: Story = {args: {slices: [{label: 'Completed and verified by QA', value: 50}, {label: 'Waiting on external stakeholder review', value: 30}, {label: 'Not started', value: 20}]}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {slices: []},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    await expect(c.getByText('No data to show')).toBeVisible();
    await expectEmptyRoot(canvasElement, args.title);
    // The empty state keeps the height of the grid (10 rows of 14 with 3 gaps = 167), so nothing below jumps.
    const empty = c.getByRole('img', {name: 'Task status. No data to show'});
    await expect(empty.getBoundingClientRect().height).toBe(167);
  },
};
/** Slices that are all zero are no data either: same empty state. */
export const EmptyAllZero: Story = {
  args: {slices: [{label: 'A', value: 0}, {label: 'B', value: 0}]},
  play: async ({canvasElement, args}) => {
    const c = within(canvasElement);
    await expect(c.getByText('No data to show')).toBeVisible();
    await expectEmptyRoot(canvasElement, args.title);
    await expect(c.getByRole('img', {name: 'Task status. No data to show'}).getBoundingClientRect().height).toBe(167);
  },
};

/** In a container narrower than the grid, the squares shrink to fit (still square) instead of overflowing it. */
export const NarrowContainer: Story = {
  render: (args) => <View style={{width: 120}}><WaffleChart {...args} /></View>,
  play: async ({canvasElement}) => {
    const svg = canvasElement.querySelector('svg')!;
    await waitFor(() => expect(svg.getBoundingClientRect().width).toBeLessThanOrEqual(120));
    const rect = svg.querySelector('rect')!;
    await expect(Number(rect.getAttribute('width'))).toBe(Number(rect.getAttribute('height')));
  },
};

/** Padding on `style` is not room for the grid: with 20px each side in a 160px box, the grid fits the 120px inside. */
export const PaddedNarrowContainer: Story = {
  render: (args) => <View style={{width: 160}}><WaffleChart {...args} style={{padding: 20}} /></View>,
  play: async ({canvasElement}) => {
    const svg = canvasElement.querySelector('svg')!;
    const box = (canvasElement.querySelector('[role="img"]') as HTMLElement).getBoundingClientRect();
    await waitFor(() => expect(svg.getBoundingClientRect().width).toBeLessThanOrEqual(120));
    await expect(svg.getBoundingClientRect().right).toBeLessThanOrEqual(box.right - 20 + 0.5);
  },
};

/** Empty, the grid's room is measured inside the root's padding too, so the placeholder keeps the height the grid
    would have (cell 9 in 120 of room: 10 rows of 9 with 3 gaps = 117), not the height measured across the padding. */
export const EmptyPaddedStyle: Story = {
  args: {slices: []},
  render: (args) => <View style={{width: 160}}><WaffleChart {...args} style={{padding: 20}} /></View>,
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    const empty = within(canvasElement).getByText('No data to show').parentElement!;
    await waitFor(() => expect(empty.getBoundingClientRect().height).toBe(117));
  },
};

/** Each part is named in a legend: colour alone could not say which square is which. */
export const WaffleLegend: Story = {
  args: {slices: [{label: 'Done', value: 50}, {label: 'In progress', value: 30}, {label: 'Blocked', value: 20}]},
  play: async ({canvasElement}) => {
    const items = await within(canvasElement).findAllByRole('listitem');
    await expect(items.map(i => i.textContent)).toEqual(['Done', 'In progress', 'Blocked']);
  },
};

/** A part of zero draws no square, so it is not listed either: a legend entry with nothing to match read as a bug. */
export const WaffleLegendSkipsZero: Story = {
  args: {slices: [{label: 'Done', value: 50}, {label: 'Cancelled', value: 0}, {label: 'Blocked', value: 50}]},
  play: async ({canvasElement}) => {
    const items = await within(canvasElement).findAllByRole('listitem');
    await expect(items.map(i => i.textContent)).toEqual(['Done', 'Blocked']);
  },
};

/** The legend swatch is a square, the shape of the marks it names, not a line. */
export const WaffleLegendSquares: Story = {
  play: async ({canvasElement}) => {
    const items = await within(canvasElement).findAllByRole('listitem');
    for (const item of items) {
      await expect(item.querySelector('svg rect')).not.toBeNull();
      await expect(item.querySelector('svg path')).toBeNull();
    }
  },
};

export const Pictogram: Story = {render: () => <PictogramChart rows={pictogramRows} per={50} title="Orders (each icon = 50)" />};
export const PictogramPerson: Story = {render: () => <PictogramChart rows={pictogramRows} per={50} glyph="person" size={20} />};
export const PictogramSquare: Story = {render: () => <PictogramChart rows={pictogramRows} per={50} glyph="square" />};
/** `per` of 0 (or less) has no meaning: the default unit of 100 is used instead of an infinite row of glyphs, which threw. */
export const PictogramZeroPer: Story = {
  render: () => <PictogramChart rows={pictogramRows} per={0} title="Orders" />,
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('img').getAttribute('aria-label')).toContain('Each mark is 100');
  },
};
export const PictogramEmpty: Story = {
  render: () => <PictogramChart rows={[]} title="Pictogram" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Pictogram'); },
};
export const Sunburst: Story = {render: () => <SunburstChart root={hierarchy} title="Headcount hierarchy" />};
export const SunburstEmpty: Story = {
  render: () => <SunburstChart title="Sunburst" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Sunburst'); },
};
export const Marimekko: Story = {render: () => <MarimekkoChart columns={marimekkoColumns} title="Revenue by region and product" />};
/** Parts are named in a legend: they were identified by colour alone. */
export const MarimekkoLegend: Story = {
  render: () => <MarimekkoChart columns={marimekkoColumns} title="Revenue by region and product" />,
  play: async ({canvasElement}) => {
    const items = within(canvasElement).getAllByRole('listitem');
    await expect(items.map(i => i.textContent)).toEqual(['Hardware', 'Software']);
  },
};
/** Columns whose parts differ in order and set: each part keeps one colour and every distinct part is in the legend. */
export const MarimekkoMixedParts: Story = {
  render: () => <MarimekkoChart title="Revenue by region and product" columns={[
    {label: 'Americas', width: 50, parts: [{label: 'Hardware', value: 40}, {label: 'Software', value: 60}]},
    {label: 'Europe', width: 50, parts: [{label: 'Services', value: 30}, {label: 'Hardware', value: 70}]},
  ]} />,
  play: async ({canvasElement}) => {
    const items = within(canvasElement).getAllByRole('listitem');
    await expect(items.map(i => i.textContent)).toEqual(['Hardware', 'Software', 'Services']);
    await waitFor(() => expect(canvasElement.querySelectorAll('svg rect')).toHaveLength(4));
    const fills = [...canvasElement.querySelectorAll('svg rect')].map(r => r.getAttribute('fill'));
    // Americas/Hardware and Europe/Hardware share a colour; three parts, three colours.
    await expect(fills[0]).toBe(fills[3]);
    await expect(new Set(fills).size).toBe(3);
  },
};
export const MarimekkoEmpty: Story = {
  render: () => <MarimekkoChart columns={[]} title="Marimekko" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Marimekko'); },
};
export const RadialBar: Story = {render: () => <RadialBarChart rows={radialBarRows} max={100} unit="%" title="Resource usage" />};
/** Many rows: every ring keeps a positive inner radius. The innermost ones went below zero and drew garbage arcs. */
export const RadialBarManyRows: Story = {
  render: () => <RadialBarChart rows={Array.from({length: 30}, (_, i) => ({label: `Row ${i + 1}`, value: 10 + i * 3}))} max={100} />,
  play: async ({canvasElement}) => {
    const radii = [...canvasElement.querySelectorAll('path')].flatMap(p => [...(p.getAttribute('d') ?? '').matchAll(/A(-?[\d.]+)/g)].map(m => Number(m[1])));
    await expect(radii.length).toBeGreaterThan(0);
    await expect(Math.min(...radii)).toBeGreaterThanOrEqual(0);
  },
};
export const RadialBarEmpty: Story = {
  render: () => <RadialBarChart rows={[]} title="RadialBar" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'RadialBar'); },
};
