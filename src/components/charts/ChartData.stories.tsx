import React from 'react';
import {View, Text, Pressable} from '../../rn';
import {expect, userEvent, waitFor} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {useTheme} from '../../theme/ThemeProvider';
import {BarChart} from './BarChart';
import {BulletChart, CandlestickChart, GanttChart} from './CandlestickChart';
import {ArcDiagram, ChordChart, NetworkChart, ParallelCoordinatesChart, ScatterMatrixChart} from './ChordChart';
import {ActivityRingsChart, CirclePackChart, IcicleChart, SpiralChart, WordCloudChart} from './CirclePackChart';
import {ComboChart, DotPlotChart, NormalizedBarChart, RangeBarChart, StepAreaChart} from './ComboChart';
import {DonutChart} from './DonutChart';
import {FunnelChart, SankeyChart, TreemapChart, WaterfallChart} from './FunnelChart';
import {Grade} from './Grade';
import {ContourChart, HexbinChart, MatrixChart, QuadrantChart, VoronoiChart} from './HexbinChart';
import {AreaChart, LineChart, Sparkline} from './LineChart';
import {BumpChart, DumbbellChart, LollipopChart, ParetoChart, PopulationPyramidChart, SlopeChart, TornadoChart} from './LollipopChart';
import {HeatmapChart, PolarAreaChart, RadarChart} from './RadarChart';
import {BoxPlotChart, BubbleChart, HistogramChart, ScatterChart} from './ScatterChart';
import {CalendarHeatmap, RangeAreaChart, StackedAreaChart, StepLineChart, StreamGraph} from './StackedAreaChart';
import {LorenzCurveChart, RadialLineChart, SmallMultiplesChart, TimelineChart} from './TimelineChart';
import {BeeswarmChart, DensityChart, ErrorBarChart, RidgelineChart, ViolinChart} from './ViolinChart';
import {MarimekkoChart, PictogramChart, RadialBarChart, SunburstChart, WaffleChart} from './WaffleChart';
import * as S from './sampleData';

/** A chart, the props it mounts with while its data loads, and the data that arrives. */
type Case = [name: string, chart: React.ComponentType<any>, empty: object, data: object];

const none = {series: [], labels: []};
const rows = (data: object[]): [object, object] => [{rows: []}, {rows: data}];
const points = (data: object[]): [object, object] => [{points: []}, {points: data}];
const groups = (data: object[]): [object, object] => [{groups: []}, {groups: data}];
const series = (data: object[], labels: string[] = S.months): [object, object] => [none, {series: data, labels}];
const network = {nodes: S.networkNodes, links: S.networkLinks};
const chord = {nodes: S.people, links: S.chordLinks};
const distributions = S.violinGroups;

const cases: Case[] = [
  ['BarChart', BarChart, ...series(S.quarterSeries, S.quarters)],
  ['LineChart', LineChart, ...series(S.revenueSeries)],
  ['AreaChart', AreaChart, ...series(S.revenueSeries)],
  ['Sparkline', Sparkline, {data: []}, {data: S.sparkData}],
  ['CandlestickChart', CandlestickChart, {candles: []}, {candles: S.candles}],
  ['BulletChart', BulletChart, ...rows(S.bulletRows)],
  ['GanttChart', GanttChart, {tasks: []}, {tasks: S.ganttTasks}],
  ['ChordChart', ChordChart, {nodes: [], links: []}, chord],
  ['ArcDiagram', ArcDiagram, {nodes: [], links: []}, chord],
  ['NetworkChart', NetworkChart, {nodes: [], links: []}, network],
  ['ParallelCoordinatesChart', ParallelCoordinatesChart, {dimensions: [], rows: []}, {dimensions: S.carDimensions, rows: S.carRows}],
  ['ScatterMatrixChart', ScatterMatrixChart, {dimensions: [], rows: []}, {dimensions: S.matrixDimensions, rows: S.matrixRows}],
  ['CirclePackChart', CirclePackChart, {nodes: []}, {nodes: S.packNodes}],
  ['IcicleChart', IcicleChart, {}, {root: S.hierarchy}],
  ['WordCloudChart', WordCloudChart, {words: []}, {words: S.words}],
  ['ActivityRingsChart', ActivityRingsChart, {rings: []}, {rings: S.rings}],
  ['SpiralChart', SpiralChart, {data: []}, {data: S.spiralData}],
  ['ComboChart', ComboChart, {labels: []}, {labels: S.comboLabels, bars: S.comboBars, line: S.comboLine}],
  ['DotPlotChart', DotPlotChart, ...rows(S.dotRows)],
  ['RangeBarChart', RangeBarChart, ...rows(S.rangeRows)],
  ['StepAreaChart', StepAreaChart, ...series(S.revenueSeries)],
  ['NormalizedBarChart', NormalizedBarChart, ...series(S.quarterSeries, S.quarters)],
  ['DonutChart', DonutChart, {slices: []}, {slices: S.slices}],
  ['FunnelChart', FunnelChart, {stages: []}, {stages: S.funnelStages}],
  ['WaterfallChart', WaterfallChart, {steps: []}, {steps: S.waterfallSteps}],
  ['SankeyChart', SankeyChart, {links: []}, {links: S.sankeyLinks}],
  ['TreemapChart', TreemapChart, {nodes: []}, {nodes: S.treemapNodes}],
  ['Grade', Grade, {columns: S.gradeColumns, rows: []}, {columns: S.gradeColumns, rows: S.gradeRows}],
  ['HexbinChart', HexbinChart, ...points(S.clusterPoints)],
  ['ContourChart', ContourChart, ...points(S.clusterPoints)],
  ['QuadrantChart', QuadrantChart, ...points(S.quadrantPoints)],
  ['VoronoiChart', VoronoiChart, ...points(S.quadrantPoints)],
  ['MatrixChart', MatrixChart, {nodes: [], links: []}, chord],
  ['LollipopChart', LollipopChart, ...rows(S.rankRows)],
  ['DumbbellChart', DumbbellChart, ...rows(S.lollipopChangeRows)],
  ['SlopeChart', SlopeChart, {series: [], stops: []}, {series: S.slopeSeries, stops: ['2024', '2025']}],
  ['BumpChart', BumpChart, {series: [], stops: []}, {series: S.slopeSeries, stops: ['2024', '2025']}],
  ['ParetoChart', ParetoChart, ...rows(S.paretoRows)],
  ['PopulationPyramidChart', PopulationPyramidChart, ...rows(S.pyramidRows)],
  ['TornadoChart', TornadoChart, ...rows(S.pyramidRows)],
  ['RadarChart', RadarChart, {axes: [], series: []}, {axes: S.radarAxes, series: S.radarSeries}],
  ['PolarAreaChart', PolarAreaChart, {slices: []}, {slices: S.slices}],
  ['HeatmapChart', HeatmapChart, {matrix: []}, {matrix: S.heatMatrix, rowLabels: S.heatRows, colLabels: S.heatCols}],
  ['ScatterChart', ScatterChart, {series: []}, {series: S.scatterSeries}],
  ['BubbleChart', BubbleChart, {series: []}, {series: S.scatterSeries}],
  ['HistogramChart', HistogramChart, {data: []}, {data: S.normalSamples(80, 50, 10)}],
  ['BoxPlotChart', BoxPlotChart, ...groups(S.boxGroups)],
  ['StackedAreaChart', StackedAreaChart, ...series(S.stackedSeries, S.stackedLabels)],
  ['StreamGraph', StreamGraph, ...series(S.stackedSeries, S.stackedLabels)],
  ['StepLineChart', StepLineChart, ...series(S.revenueSeries)],
  ['RangeAreaChart', RangeAreaChart, {labels: []}, {band: S.rangeBand, labels: S.months}],
  ['CalendarHeatmap', CalendarHeatmap, {values: []}, {values: S.calendarValues}],
  ['TimelineChart', TimelineChart, {events: []}, {events: S.timelineEvents}],
  ['LorenzCurveChart', LorenzCurveChart, {values: []}, {values: S.incomeValues}],
  ['SmallMultiplesChart', SmallMultiplesChart, {panels: []}, {panels: S.smallPanels}],
  ['RadialLineChart', RadialLineChart, {series: [], axes: []}, {series: S.radarSeries, axes: S.radarAxes}],
  ['ViolinChart', ViolinChart, ...groups(distributions)],
  ['RidgelineChart', RidgelineChart, ...groups(distributions)],
  ['BeeswarmChart', BeeswarmChart, ...groups(distributions)],
  ['DensityChart', DensityChart, {series: []}, {series: distributions}],
  ['ErrorBarChart', ErrorBarChart, ...points(S.errorPoints)],
  ['WaffleChart', WaffleChart, {slices: []}, {slices: S.waffleSlices}],
  ['PictogramChart', PictogramChart, ...rows(S.pictogramRows)],
  ['SunburstChart', SunburstChart, {}, {root: S.hierarchy}],
  ['MarimekkoChart', MarimekkoChart, {columns: []}, {columns: S.marimekkoColumns}],
  ['RadialBarChart', RadialBarChart, ...rows(S.radialBarRows)],
];

/* A few charts per story: all of them on one page outlast the test's time limit. */
const BATCH = 10;
const batchOf = (only?: string, batch = 0) => (only ? cases.filter(([name]) => name === only) : cases.slice(batch * BATCH, (batch + 1) * BATCH));

/** Each chart twice: mounted empty and given data by the button, and mounted with the data from the start. */
function ArrivingData({only, batch}: {only?: string; batch?: number}) {
  const {colors, typescale} = useTheme();
  const [loaded, setLoaded] = React.useState(false);
  return (
    <View style={{gap: 16}}>
      <Pressable accessibilityRole="button" onPress={() => setLoaded(true)}>
        <Text style={[typescale.labelLarge, {color: colors.primary}]}>Load data</Text>
      </Pressable>
      {batchOf(only, batch).map(([name, Chart, empty, data]) => (
        <View key={name} style={{flexDirection: 'row', gap: 16}}>
          <View testID={`late-${name}`} style={{width: 360}}><Chart {...(loaded ? data : empty)} /></View>
          <View testID={`fresh-${name}`} style={{width: 360}}><Chart {...data} /></View>
        </View>
      ))}
    </View>
  );
}

/** What a reader sees: every element's box inside the chart, and the text of each leaf. Not the markup, whose
 *  attribute order differs on a node React reused. */
function drawn(root: HTMLElement) {
  const origin = root.getBoundingClientRect();
  return [...root.querySelectorAll('*')].map((el) => {
    const r = el.getBoundingClientRect();
    const box = [r.left - origin.left, r.top - origin.top, r.width, r.height].map(Math.round).join(' ');
    return `${el.tagName} ${box} ${el.children.length ? '' : el.textContent}`;
  }).join('\n');
}

const meta = {
  title: 'Charts/Data arriving',
  tags: ['autodocs'],
  component: ArrivingData,
  argTypes: {only: {control: 'select', options: cases.map(([name]) => name)}},
} satisfies Meta<typeof ArrivingData>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {args: {only: 'CandlestickChart'}};

/** A chart that mounted empty draws the same as one that had its data from the start. */
const arrives: Story['play'] = async ({canvas, args}) => {
  // Every chart has been laid out empty before the data arrives, as when a request is still in flight.
  await new Promise((resolve) => setTimeout(resolve, 300));
  await userEvent.click(canvas.getByRole('button', {name: 'Load data'}));
  await waitFor(async () => {
    const blank = batchOf(args.only, args.batch).map(([name]) => name)
      .filter((name) => drawn(canvas.getByTestId(`late-${name}`)) !== drawn(canvas.getByTestId(`fresh-${name}`)));
    await expect(blank).toEqual([]);
  }, {timeout: 4000});
};
const story = (batch: number): Story => ({tags: ['!autodocs'], args: {batch}, play: arrives!});

export const Arrives1: Story = story(0);
export const Arrives2: Story = story(1);
export const Arrives3: Story = story(2);
export const Arrives4: Story = story(3);
export const Arrives5: Story = story(4);
export const Arrives6: Story = story(5);
export const Arrives7: Story = story(6);

/** No chart is left out of the stories above. */
export const EveryChartIsCovered: Story = {
  tags: ['!autodocs'],
  args: {only: 'CandlestickChart'},
  play: async () => { await expect(cases.length).toBeLessThanOrEqual(7 * BATCH); },
};
