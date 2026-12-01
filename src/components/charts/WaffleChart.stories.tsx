import {expect, within} from 'storybook/test';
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
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByText('No data to show')).toBeVisible();
  },
};

export const Pictogram: Story = {render: () => <PictogramChart rows={pictogramRows} per={50} title="Orders (each icon = 50)" />};
export const PictogramPerson: Story = {render: () => <PictogramChart rows={pictogramRows} per={50} glyph="person" size={20} />};
export const PictogramSquare: Story = {render: () => <PictogramChart rows={pictogramRows} per={50} glyph="square" />};
export const PictogramEmpty: Story = {render: () => <PictogramChart rows={[]} />};
export const Sunburst: Story = {render: () => <SunburstChart root={hierarchy} title="Headcount hierarchy" />};
export const SunburstEmpty: Story = {render: () => <SunburstChart />};
export const Marimekko: Story = {render: () => <MarimekkoChart columns={marimekkoColumns} title="Revenue by region and product" />};
export const MarimekkoEmpty: Story = {render: () => <MarimekkoChart columns={[]} />};
export const RadialBar: Story = {render: () => <RadialBarChart rows={radialBarRows} max={100} unit="%" title="Resource usage" />};
export const RadialBarEmpty: Story = {render: () => <RadialBarChart rows={[]} />};
