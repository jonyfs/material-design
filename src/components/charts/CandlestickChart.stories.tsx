import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {CandlestickChart, BulletChart, GanttChart} from './CandlestickChart';
import {candles, manyCandles, bulletRows, ganttTasks} from './sampleData';

const meta = {
  title: 'Charts/CandlestickChart',
  component: CandlestickChart,
  tags: ['autodocs'],
  args: {candles, height: 200, title: 'Weekly price action'},
  argTypes: {
    height: {control: {type: 'number', min: 100, max: 480, step: 10}},
    title: {control: 'text'},
  },
} satisfies Meta<typeof CandlestickChart>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ManyPoints: Story = {args: {candles: manyCandles, title: '60 sessions'}};
export const Empty: Story = {args: {candles: []}};

export const Bullet: Story = {render: () => <BulletChart rows={bulletRows} title="Targets vs actuals" />};
export const BulletAccent: Story = {render: () => <BulletChart rows={bulletRows} accent="tertiary" max={1600} title="Shared scale" />};
export const BulletEmpty: Story = {render: () => <BulletChart rows={[]} />};
export const Gantt: Story = {render: () => <GanttChart tasks={ganttTasks} title="Project plan" />};
export const GanttEmpty: Story = {render: () => <GanttChart tasks={[]} />};
