import {expect, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import {expectFiniteChart} from '../../testing/expectFiniteChart';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {RadarChart, PolarAreaChart, HeatmapChart} from './RadarChart';
import {radarAxes, radarSeries, slices, heatMatrix, heatRows, heatCols, longLabels} from './sampleData';

const meta = {
  title: 'Charts/RadarChart',
  tags: ['autodocs'],
  component: RadarChart,
  args: {axes: radarAxes, series: radarSeries, size: 220, max: 100, rings: 4, fill: true, title: 'Product comparison'},
  argTypes: {
    fill: {control: 'boolean'},
    size: {control: {type: 'number', min: 120, max: 480, step: 10}},
    max: {control: {type: 'number', min: 1, max: 1000}},
    rings: {control: {type: 'number', min: 1, max: 10, step: 1}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof RadarChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Outline: Story = {args: {fill: false}};
/**
 * Two series are told apart by colour and dash, so a legend names them. Without it the reader saw two
 * outlines and no way to know which model was which. The legend sits below the drawing, not over it.
 */
export const SeriesLegend: Story = {
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const items = c.getAllByRole('listitem');
    await expect(items.map(i => i.textContent)).toEqual(['Model A', 'Model B']);
    const svg = canvasElement.querySelector('svg')!.getBoundingClientRect();
    await expect(items[0]!.getBoundingClientRect().top).toBeGreaterThanOrEqual(svg.bottom);
  },
};
/** One series needs no legend: the title names it. */
export const SingleSeriesNoLegend: Story = {
  args: {series: [{label: 'Model A', data: [80, 65, 70, 90, 55, 75]}]},
  play: async ({canvasElement}) => { await expect(within(canvasElement).queryAllByRole('listitem')).toHaveLength(0); },
};
/**
 * A missing value (null, NaN) or a series shorter than the axes leaves a gap: the outline breaks there and is
 * not closed or filled, so the chart does not invent a value. It printed NaN into the polygon and the series vanished.
 */
export const MissingValues: Story = {
  args: {series: [{label: 'Model A', data: [80, null, 70, NaN, 55, 75]}, {label: 'Model B', data: [60, 85, 80]}]},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    const a = within(canvasElement).getByRole('img').getAttribute('aria-label') ?? '';
    await expect(a).toContain('Reliability no value');
    await expect(a).toContain('Model B: Speed 60, Reliability 85, Comfort 80, Safety no value');
    // 4 finite points of A and 3 of B get markers; the gaps get none
    await expect(canvasElement.querySelectorAll('circle')).toHaveLength(7);
  },
};
export const LongLabels: Story = {args: {axes: longLabels, series: [{label: 'Score', data: [80, 55, 70, 40, 90]}], size: 300}};
export const Empty: Story = {args: {axes: [], series: []}, play: async ({canvasElement, args}) => { await expectEmptyRoot(canvasElement, args.title); }};

export const PolarArea: Story = {render: () => <PolarAreaChart slices={slices} title="Traffic sources" />};
/** Each sector is named at the rim. It was colour only, and with more than six sectors the palette repeats. */
export const PolarAreaLabels: Story = {
  render: () => <PolarAreaChart slices={slices} title="Traffic sources" />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const root = c.getByRole('img').getBoundingClientRect();
    for (const s of slices) {
      const t = c.getByText(s.label);
      await expect(t).toBeVisible();
      await expect(t.scrollWidth).toBeLessThanOrEqual(t.clientWidth);
      const r = t.getBoundingClientRect();
      await expect(r.left).toBeGreaterThanOrEqual(root.left - 1);
      await expect(r.right).toBeLessThanOrEqual(root.right + 1);
    }
  },
};
export const PolarAreaEmpty: Story = {
  render: () => <PolarAreaChart slices={[]} title="PolarArea" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'PolarArea'); },
};

/** Every text node fits its box (nothing cut or ellipsised) and stays inside the chart. */
const expectLabelsFit = async (canvasElement: HTMLElement, texts: string[]) => {
  const c = within(canvasElement);
  const box = c.getAllByRole('img')[0]!.getBoundingClientRect();
  for (const s of texts) {
    const el = c.getByText(s);
    await expect(el.scrollWidth).toBeLessThanOrEqual(el.clientWidth);
    const r = el.getBoundingClientRect();
    await expect(r.left).toBeGreaterThanOrEqual(box.left - 1);
    await expect(r.right).toBeLessThanOrEqual(box.right + 1);
  }
};
const WIDE_AXES = ['WWWWWW', 'MMMMMM', 'Wm%', 'Mass', 'Width'];
/** Labels of wide glyphs fit: their boxes were sized from an average glyph (5.6 or 6.4px), which W and M exceed. */
export const WideGlyphLabels: Story = {
  args: {axes: WIDE_AXES, series: [{label: 'Score', data: [80, 55, 70, 40, 90]}], size: 240},
  play: async ({canvasElement}) => { await expectLabelsFit(canvasElement, WIDE_AXES); },
};
const WIDE_SLICES = [{label: 'WWWWWW', value: 40}, {label: 'MMMMM', value: 25}, {label: 'Web%', value: 20}, {label: 'Mail', value: 15}];
export const PolarAreaWideLabels: Story = {
  render: () => <PolarAreaChart slices={WIDE_SLICES} size={240} title="Traffic sources" />,
  play: async ({canvasElement}) => { await expectLabelsFit(canvasElement, WIDE_SLICES.map(s => s.label)); },
};
export const Heatmap: Story = {render: () => <HeatmapChart matrix={heatMatrix} rowLabels={heatRows} colLabels={heatCols} title="Support tickets by hour" />};
export const HeatmapAccent: Story = {render: () => <HeatmapChart matrix={heatMatrix} rowLabels={heatRows} colLabels={heatCols} accent="tertiary" cell={32} gap={4} />};
export const HeatmapEmpty: Story = {
  render: () => <HeatmapChart matrix={[]} title="Heatmap" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Heatmap'); },
};
