import {View} from '../../rn';
import {expect, waitFor, within} from 'storybook/test';
import {expectEmptyRoot} from '../../testing/expectChartEmpty';
import {expectFiniteChart} from '../../testing/expectFiniteChart';
import {expectAxisLabels} from '../../testing/expectAxisLabels';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ViolinChart, RidgelineChart, DensityChart, BeeswarmChart, ErrorBarChart} from './ViolinChart';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {violinGroups, errorPoints, normalSamples} from './sampleData';

const meta = {
  title: 'Charts/ViolinChart',
  tags: ['autodocs'],
  component: ViolinChart,
  args: {groups: violinGroups, height: 200, showMedian: true, title: 'Session length by time of day'},
  argTypes: {
    showMedian: {control: 'boolean'},
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof ViolinChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoMedian: Story = {args: {showMedian: false}};
export const ManyPoints: Story = {args: {groups: violinGroups.map((g, i) => ({...g, data: normalSamples(2000, 45 + i * 8, 9, i + 1)}))}};
export const LongLabels: Story = {args: {groups: violinGroups.map((g, i) => ({...g, label: ['Early morning commuters', 'Lunch-break browsers', 'Late evening readers'][i]}))}};
/** No data: a message instead of an empty box that looks like a failed render. */
export const Empty: Story = {
  args: {groups: []},
  play: async ({canvasElement, args}) => {
    await expectEmptyRoot(canvasElement, args.title);
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const Ridgeline: Story = {render: () => <RidgelineChart groups={violinGroups} title="Ridgeline" />};
export const RidgelineOverlap: Story = {render: () => <RidgelineChart groups={violinGroups} overlap={0.9} />};
export const RidgelineEmpty: Story = {
  render: () => <RidgelineChart groups={[]} title="Ridgeline" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Ridgeline'); },
};
export const Density: Story = {render: () => <DensityChart series={violinGroups} title="Density curves" />};
export const DensityOutline: Story = {render: () => <DensityChart series={violinGroups} fill={false} />};
export const DensityEmpty: Story = {
  render: () => <DensityChart series={[]} title="Density" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Density'); },
};
export const Beeswarm: Story = {render: () => <BeeswarmChart groups={violinGroups.map(g => ({...g, data: g.data.slice(0, 40)}))} title="Beeswarm" />};
export const BeeswarmEmpty: Story = {
  render: () => <BeeswarmChart groups={[]} title="Beeswarm" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Beeswarm'); },
};
export const ErrorBar: Story = {render: () => <ErrorBarChart points={errorPoints} title="Estimate with 95% interval" />};
export const ErrorBarSecondary: Story = {render: () => <ErrorBarChart points={errorPoints} accent="secondary" />};
export const ErrorBarEmpty: Story = {
  render: () => <ErrorBarChart points={[]} title="ErrorBar" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'ErrorBar'); },
};

/** An even number of values has the mean of the middle pair as its median: [1, 2, 3, 4] is 2.5, not 3. */
export const EvenCountMedian: Story = {
  args: {groups: [{label: 'A', data: [1, 2, 3, 4]}], title: 'Even count'},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('img').getAttribute('aria-label')).toContain('median 2.5,');
  },
};

/** The tallest ridge fits under the top edge (the first row's peak used to rise above it and was cut), and the summary names the groups. */
export const RidgelineFitsAndNamesGroups: Story = {
  render: () => <RidgelineChart groups={violinGroups} title="Wait times" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('path').length).toBeGreaterThan(0));
    for (const p of canvasElement.querySelectorAll<SVGPathElement>('path')) await expect(p.getBBox().y).toBeGreaterThanOrEqual(-0.5);
    const name = within(canvasElement).getByRole('img').getAttribute('aria-label') ?? '';
    for (const g of violinGroups) await expect(name).toContain(g.label);
  },
};

const attrs = (el: HTMLElement, sel: string, a: string) => [...el.querySelectorAll(sel)].map(n => Number(n.getAttribute(a)));
const span = (v: number[]) => Math.max(...v) - Math.min(...v);
const label = (el: HTMLElement) => within(el).getAllByRole('img')[0]?.getAttribute('aria-label') ?? '';

/** The violin prints its value axis in the gutter it reserves. */
export const ViolinAxis: Story = {
  play: async ({canvasElement}) => { await expectAxisLabels(canvasElement, 3); },
};
/**
 * A group with no values keeps its slot and draws nothing; it is named "no values". It announced
 * "median NaN, range undefined to undefined" and drew a median line at zero.
 */
export const ViolinEmptyGroup: Story = {
  args: {groups: [{label: 'Morning', data: [40, 44, 47, 52]}, {label: 'Night', data: []}], title: 'Session length'},
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(label(canvasElement)).toBe('Session length. Morning: 4 values, median 45.5, range 40 to 52. Night: no values.');
    await expect(canvasElement.querySelectorAll('path')).toHaveLength(1);
    await expect(canvasElement.querySelectorAll('line').length).toBeLessThanOrEqual(1 + 8);
  },
};
/** Every group empty: the shared empty state, not a blank box. */
export const ViolinAllGroupsEmpty: Story = {
  args: {groups: [{label: 'A', data: []}], title: 'Session length'},
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Session length'); },
};

/** Values far from zero fill the plot height (zero was forced in and squeezed them into a band) and the axis prints. */
export const BeeswarmNarrowRange: Story = {
  render: () => <BeeswarmChart groups={[{label: 'A', data: [1000, 1002, 1005, 1007, 1010]}]} title="Build time" />,
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(span(attrs(canvasElement, 'circle', 'cy'))).toBeGreaterThan(100);
    await expectAxisLabels(canvasElement, 3);
  },
};
/** All values equal: no NaN, the dots sit inside the plot. */
export const BeeswarmAllEqual: Story = {
  render: () => <BeeswarmChart groups={[{label: 'A', data: [7, 7, 7]}]} title="Flat" />,
  play: async ({canvasElement}) => { await expectFiniteChart(canvasElement); },
};
export const BeeswarmNoValues: Story = {
  render: () => <BeeswarmChart groups={[]} title="Build time" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Build time'); },
};

/** Intervals far from zero use the plot height, and the axis prints. */
export const ErrorBarNarrowRange: Story = {
  render: () => <ErrorBarChart points={[{label: 'A', value: 1004, low: 1000, high: 1008}, {label: 'B', value: 1006, low: 1003, high: 1010}]} labels={['A', 'B']} title="Estimates" />,
  play: async ({canvasElement}) => {
    await expectFiniteChart(canvasElement);
    await expect(span(attrs(canvasElement, 'circle', 'cy'))).toBeGreaterThan(10);
    await expect(span([...attrs(canvasElement, 'line', 'y1'), ...attrs(canvasElement, 'line', 'y2')])).toBeGreaterThan(100);
    await expectAxisLabels(canvasElement, 3);
  },
};
/** A zero-width interval (low = high = value) has no span to scale: no NaN. */
export const ErrorBarDegenerate: Story = {
  render: () => <ErrorBarChart points={[{label: 'A', value: 4, low: 4, high: 4}]} title="Exact" />,
  play: async ({canvasElement}) => { await expectFiniteChart(canvasElement); },
};
export const ErrorBarNoValues: Story = {
  render: () => <ErrorBarChart points={[]} title="Estimates" />,
  play: async ({canvasElement}) => { await expectEmptyRoot(canvasElement, 'Estimates'); },
};
/** Category labels sit under their marks: the label row starts at the plot, not at the container edge. */
export const ErrorBarLabelsUnderMarks: Story = {
  render: () => <ErrorBarChart points={errorPoints} labels={errorPoints.map(p => p.label)} title="Estimates" />,
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('circle').length).toBe(4));
    const svgLeft = canvasElement.querySelector('svg')!.getBoundingClientRect().left;
    const cxs = attrs(canvasElement, 'circle', 'cx');
    for (const [i, p] of errorPoints.entries()) {
      const r = within(canvasElement).getByText(p.label).getBoundingClientRect();
      await expect(Math.abs(r.left + r.width / 2 - (svgLeft + cxs[i]!))).toBeLessThan(2);
    }
  },
};

/** A tall label line: the lowest y label stays clear of the group names, which have their own row (PR #473 N3). */
export const TallLabelLine: Story = {
  tags: ['!autodocs'],
  decorators: [(Frame) => <ThemeProvider typescale={{labelSmall: {lineHeight: 48}}}><View style={{width: 360}}><Frame /></View></ThemeProvider>],
  render: () => <ErrorBarChart points={[{value: 50, low: 0, high: 100}]} labels={['Morning']} />,
  play: async ({canvas}) => {
    await waitFor(async () => {
      const name = canvas.getByText('Morning').getBoundingClientRect();
      const ys = canvas.getAllByText(/^-?[\d.]+$/).map((l) => l.getBoundingClientRect().bottom);
      await expect(Math.max(...ys)).toBeLessThanOrEqual(name.top + 0.5);
    });
  },
};
