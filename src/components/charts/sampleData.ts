/** Shared sample data for the chart stories. English labels, small realistic datasets. */

export const accents = ['primary', 'secondary', 'tertiary', 'error'] as const;
export const accentControl = {control: 'select', options: [...accents]} as const;

export const months =['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const quarters = ['Q1', 'Q2', 'Q3', 'Q4'];
export const longLabels = [
  'Enterprise subscriptions (annual)', 'Self-serve monthly plans', 'Professional services and onboarding',
  'Marketplace partner commissions', 'Hardware accessories',
];

/** Deterministic pseudo-random generator so stories render identically on every load. */
export function seeded(seed = 7) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
export function normalSamples(n: number, mean: number, sd: number, seed = 7): number[] {
  const r = seeded(seed);
  return Array.from({length: n}, () => {
    const u = Math.max(r(), 1e-6), v = r();
    return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  });
}
export function walk(n: number, start = 50, step = 6, seed = 3): number[] {
  const r = seeded(seed);
  let v = start;
  return Array.from({length: n}, () => { v = Math.max(1, v + (r() - 0.45) * step); return Math.round(v * 10) / 10; });
}

export const revenueSeries = [
  {label: '2024', data: [42, 48, 51, 49, 58, 63, 61, 67, 72, 70, 78, 85]},
  {label: '2025', data: [51, 55, 60, 62, 70, 74, 79, 83, 88, 92, 99, 108]},
];
export const quarterSeries = [
  {label: 'Product', data: [120, 135, 150, 170]},
  {label: 'Services', data: [60, 66, 62, 75]},
  {label: 'Support', data: [30, 34, 38, 41]},
];
export const manyPointsSeries = [{label: 'Daily active users', data: walk(120, 400, 40)}];
export const manyLabels = Array.from({length: 120}, (_, i) => `D${i + 1}`);

export const slices = [
  {label: 'Direct', value: 38}, {label: 'Search', value: 27}, {label: 'Social', value: 18},
  {label: 'Email', value: 11}, {label: 'Referral', value: 6},
];
export const longSlices = longLabels.map((label, i) => ({label, value: [44, 26, 15, 10, 5][i]}));

export const rankRows = [
  {label: 'Lisbon', value: 92}, {label: 'Berlin', value: 81}, {label: 'Toronto', value: 74},
  {label: 'Austin', value: 66}, {label: 'Osaka', value: 58}, {label: 'Nairobi', value: 41},
];
export const longRankRows = longLabels.map((label, i) => ({label, value: [88, 71, 55, 38, 21][i]}));
export const manyRankRows = Array.from({length: 30}, (_, i) => ({label: `Region ${i + 1}`, value: 100 - i * 3}));

export const candles = [
  {o: 100, h: 108, l: 97, c: 105, label: 'Mon'}, {o: 105, h: 111, l: 102, c: 103, label: 'Tue'},
  {o: 103, h: 106, l: 95, c: 98, label: 'Wed'}, {o: 98, h: 107, l: 96, c: 106, label: 'Thu'},
  {o: 106, h: 114, l: 104, c: 112, label: 'Fri'}, {o: 112, h: 115, l: 108, c: 109, label: 'Sat'},
  {o: 109, h: 118, l: 107, c: 117, label: 'Sun'},
];
export const manyCandles = (() => {
  const r = seeded(11); let p = 100;
  return Array.from({length: 60}, (_, i) => {
    const o = p, c = o + (r() - 0.48) * 8, h = Math.max(o, c) + r() * 4, l = Math.min(o, c) - r() * 4;
    p = c; return {o, h, l, c, label: `D${i + 1}`};
  });
})();
export const bulletRows = [
  {label: 'Revenue', value: 270, target: 300, ranges: [150, 225, 300]},
  {label: 'Profit', value: 22, target: 26, ranges: [15, 22, 30]},
  {label: 'New customers', value: 1400, target: 1250, ranges: [800, 1200, 1600]},
];
export const ganttTasks = [
  {label: 'Research', start: 0, end: 3, row: 0}, {label: 'Design', start: 2, end: 6, row: 1},
  {label: 'Build', start: 5, end: 12, row: 2}, {label: 'QA', start: 10, end: 14, row: 3},
  {label: 'Launch', start: 14, end: 15, row: 4},
];

export const people = ['Ana', 'Ben', 'Chloe', 'Dev', 'Elif', 'Farid'];
export const chordLinks = [
  {from: 'Ana', to: 'Ben', value: 8}, {from: 'Ana', to: 'Chloe', value: 4}, {from: 'Ben', to: 'Dev', value: 6},
  {from: 'Chloe', to: 'Elif', value: 5}, {from: 'Dev', to: 'Farid', value: 3}, {from: 'Elif', to: 'Ana', value: 7},
  {from: 'Farid', to: 'Ben', value: 2},
];
export const networkNodes = people.map((id, i) => ({id, label: id, group: i % 3, weight: 1 + (i % 3)}));
export const networkLinks = chordLinks.map(({from, to}) => ({from, to}));
export const carDimensions = ['Power', 'Weight', 'Mileage', 'Price'];
export const carRows = [
  {label: 'Sedan', values: [140, 1400, 18, 32]}, {label: 'SUV', values: [200, 1900, 12, 48]},
  {label: 'Hatchback', values: [95, 1050, 22, 21]}, {label: 'Coupe', values: [280, 1500, 10, 66]},
  {label: 'Van', values: [150, 2100, 9, 39]},
];
export const matrixRows = (() => {
  const r = seeded(5);
  return Array.from({length: 40}, () => { const a = r() * 10; return [a, a * 0.7 + r() * 3, 10 - a + r() * 2, r() * 10]; });
})();
export const matrixDimensions = ['Alpha', 'Beta', 'Gamma', 'Delta'];

export const packNodes = [
  {label: 'Web', value: 40}, {label: 'iOS', value: 28}, {label: 'Android', value: 24}, {label: 'API', value: 18},
  {label: 'Docs', value: 9}, {label: 'Infra', value: 14},
];
export const hierarchy = {
  label: 'Company', children: [
    {label: 'Engineering', children: [{label: 'Web', value: 30}, {label: 'Mobile', value: 24}, {label: 'Platform', value: 18}]},
    {label: 'Sales', children: [{label: 'EMEA', value: 20}, {label: 'AMER', value: 26}]},
    {label: 'Support', value: 14},
  ],
};
export const words = [
  {text: 'design', value: 90}, {text: 'material', value: 70}, {text: 'expressive', value: 60}, {text: 'motion', value: 45},
  {text: 'accessibility', value: 40}, {text: 'color', value: 38}, {text: 'shape', value: 30}, {text: 'type', value: 28},
  {text: 'layout', value: 22}, {text: 'theme', value: 18}, {text: 'native', value: 14},
];
export const rings = [
  {label: 'Move', value: 480, max: 600}, {label: 'Exercise', value: 24, max: 30}, {label: 'Stand', value: 9, max: 12},
];
export const spiralData = Array.from({length: 36}, (_, i) => 10 + 8 * Math.sin(i / 3) + (i % 5));

export const comboBars = {label: 'Orders', data: [120, 135, 150, 142, 170, 188]};
export const comboLine = {label: 'Conversion %', data: [2.1, 2.4, 2.3, 2.8, 3.1, 3.4]};
export const comboLabels = months.slice(0, 6);
export const dotRows = [
  {label: 'Design', values: [62, 74]}, {label: 'Engineering', values: [71, 80]}, {label: 'Sales', values: [55, 68]},
  {label: 'Support', values: [48, 63]},
];
export const rangeRows = [
  {label: 'Mon', low: 8, high: 17}, {label: 'Tue', low: 10, high: 19}, {label: 'Wed', low: 6, high: 14},
  {label: 'Thu', low: 9, high: 21}, {label: 'Fri', low: 12, high: 24},
];

export const funnelStages = [
  {label: 'Visited', value: 10000}, {label: 'Signed up', value: 4200}, {label: 'Activated', value: 2600},
  {label: 'Subscribed', value: 900}, {label: 'Retained', value: 610},
];
export const waterfallSteps = [
  {label: 'Start', value: 500, total: true}, {label: 'New', value: 180}, {label: 'Expansion', value: 90},
  {label: 'Churn', value: -120}, {label: 'Downgrade', value: -45}, {label: 'End', value: 605, total: true},
];
export const sankeyLinks = [
  {from: 'Search', to: 'Landing', value: 50}, {from: 'Social', to: 'Landing', value: 30}, {from: 'Landing', to: 'Signup', value: 45},
  {from: 'Landing', to: 'Exit', value: 35}, {from: 'Signup', to: 'Paid', value: 15}, {from: 'Signup', to: 'Free', value: 30},
];
export const treemapNodes = [
  {label: 'Cloud', value: 420}, {label: 'Mobile', value: 260}, {label: 'Desktop', value: 180},
  {label: 'IoT', value: 90}, {label: 'Edge', value: 60}, {label: 'Other', value: 30},
];

export const gradeColumns = [
  {key: 'name', label: 'Name', render: 'text' as const, width: 120},
  {key: 'revenue', label: 'Revenue', render: 'number' as const, currency: 'USD'},
  {key: 'share', label: 'Share', render: 'bar' as const, unit: '%'},
  {key: 'growth', label: 'Growth', render: 'heat' as const, unit: '%'},
];
export const gradeRows = [
  {name: 'Acme Corp', revenue: 125000, share: 32, growth: 12}, {name: 'Globex', revenue: 98000, share: 25, growth: 4},
  {name: 'Initech', revenue: 76500, share: 20, growth: 18}, {name: 'Umbrella', revenue: 54000, share: 14, growth: -3},
  {name: 'Hooli', revenue: 36000, share: 9, growth: 7},
];

export const clusterPoints = (() => {
  const r = seeded(21);
  return Array.from({length: 150}, (_, i) => ({x: (i % 2 ? 30 : 65) + (r() - 0.5) * 30, y: (i % 2 ? 40 : 60) + (r() - 0.5) * 30}));
})();
export const quadrantPoints = [
  {label: 'Search', x: 80, y: 70}, {label: 'Reports', x: 30, y: 85}, {label: 'Export', x: 60, y: 25},
  {label: 'Themes', x: 20, y: 20}, {label: 'Sync', x: 90, y: 90},
];

export const sparkData = [4, 6, 5, 8, 7, 10, 9, 12, 11, 14];
export const lollipopChangeRows = [
  {label: 'Checkout', from: 3.2, to: 4.1}, {label: 'Search', from: 2.8, to: 2.5}, {label: 'Profile', from: 3.9, to: 4.4},
  {label: 'Settings', from: 4.0, to: 3.7},
];
export const slopeSeries = [
  {label: 'Alpha', data: [1, 2, 1, 1]}, {label: 'Beta', data: [2, 1, 2, 3]}, {label: 'Gamma', data: [3, 3, 4, 2]},
  {label: 'Delta', data: [4, 4, 3, 4]},
];
export const paretoRows = [
  {label: 'Crash', value: 120}, {label: 'Slow load', value: 80}, {label: 'Login', value: 45},
  {label: 'Layout', value: 25}, {label: 'Typos', value: 10},
];
export const pyramidRows = [
  {label: '0-14', left: 18, right: 17}, {label: '15-29', left: 21, right: 20}, {label: '30-44', left: 24, right: 25},
  {label: '45-59', left: 20, right: 21}, {label: '60+', left: 17, right: 19},
];

export const radarAxes = ['Speed', 'Reliability', 'Comfort', 'Safety', 'Efficiency', 'Design'];
export const radarSeries = [
  {label: 'Model A', data: [80, 65, 70, 90, 55, 75]}, {label: 'Model B', data: [60, 85, 80, 70, 75, 60]},
];
export const heatMatrix = [
  [2, 5, 8, 6, 3], [4, 9, 7, 5, 2], [1, 3, 6, 9, 8], [0, 2, 4, 7, 10],
];
export const heatRows = ['Mon', 'Tue', 'Wed', 'Thu'];
export const heatCols = ['9am', '11am', '1pm', '3pm', '5pm'];

export const scatterSeries = (() => {
  const r = seeded(9);
  const mk = (cx: number, cy: number) => Array.from({length: 25}, () => ({x: cx + (r() - 0.5) * 30, y: cy + (r() - 0.5) * 30, r: 1 + r() * 9}));
  return [{label: 'Group A', points: mk(30, 40)}, {label: 'Group B', points: mk(65, 60)}];
})();
export const boxGroups = [
  {label: 'Control', data: normalSamples(60, 50, 10, 1)}, {label: 'Variant A', data: normalSamples(60, 58, 12, 2)},
  {label: 'Variant B', data: normalSamples(60, 54, 8, 3)},
];

export const stackedLabels = months.slice(0, 8);
export const stackedSeries = [
  {label: 'Organic', data: [30, 34, 40, 42, 48, 52, 58, 61]}, {label: 'Paid', data: [20, 22, 21, 26, 28, 30, 29, 33]},
  {label: 'Referral', data: [10, 12, 15, 14, 18, 19, 22, 24]},
];
export const rangeBand = {
  label: 'Forecast', low: [10, 12, 13, 15, 16, 18], mid: [14, 16, 18, 20, 22, 24], high: [18, 21, 24, 27, 30, 33],
};
export const calendarValues = (() => {
  const r = seeded(13); const start = new Date(Date.UTC(2025, 0, 1));
  return Array.from({length: 180}, (_, i) => {
    const d = new Date(start.getTime() + i * 86400000);
    return {date: d.toISOString().slice(0, 10), value: Math.round(r() * 10)};
  });
})();

export const timelineEvents = [
  {label: 'Kickoff', at: 0, kind: 'milestone' as const}, {label: 'Alpha', at: 3, kind: 'milestone' as const},
  {label: 'Design freeze', at: 4.5, kind: 'note' as const}, {label: 'Beta', at: 7, kind: 'milestone' as const},
  {label: 'Launch', at: 10, kind: 'milestone' as const},
];
export const incomeValues = [8, 12, 15, 21, 28, 36, 52, 75, 120, 260];
export const smallPanels = ['North', 'South', 'East', 'West', 'Central', 'Online'].map((label, i) => ({label, data: walk(14, 30 + i * 5, 5, i + 2)}));

export const violinGroups = [
  {label: 'Morning', data: normalSamples(80, 45, 8, 1)}, {label: 'Afternoon', data: normalSamples(80, 60, 12, 2)},
  {label: 'Evening', data: normalSamples(80, 52, 6, 3)},
];
export const errorPoints = [
  {label: 'A', value: 12, low: 9, high: 15}, {label: 'B', value: 18, low: 14, high: 23}, {label: 'C', value: 9, low: 7, high: 11},
  {label: 'D', value: 15, low: 10, high: 20},
];

export const waffleSlices = [{label: 'Done', value: 58}, {label: 'In progress', value: 27}, {label: 'Blocked', value: 15}];
export const pictogramRows = [{label: 'Units sold', value: 540}, {label: 'Returns', value: 90}, {label: 'Backorders', value: 210}];
export const marimekkoColumns = [
  {label: 'Americas', width: 45, parts: [{label: 'Hardware', value: 40}, {label: 'Software', value: 60}]},
  {label: 'Europe', width: 35, parts: [{label: 'Hardware', value: 30}, {label: 'Software', value: 70}]},
  {label: 'Asia', width: 20, parts: [{label: 'Hardware', value: 55}, {label: 'Software', value: 45}]},
];
export const radialBarRows = [{label: 'Storage', value: 72}, {label: 'Memory', value: 58}, {label: 'CPU', value: 35}];
