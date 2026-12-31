import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import React from 'react';
import {View} from '../../rn';
import {expect, fn, userEvent, waitFor} from 'storybook/test';
import {Grade} from './Grade';
import {gradeColumns, gradeRows} from './sampleData';
import {state} from '../../theme/tokens.js';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';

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

/** The grid never sorts the rows itself, so the story does: a press on a header reorders them. */
function SortedGrade({sortKey, sortDir = 'desc', rows = [], onSort, ...rest}: React.ComponentProps<typeof Grade>) {
  const [sort, setSort] = React.useState({key: sortKey, dir: sortDir});
  React.useEffect(() => setSort({key: sortKey, dir: sortDir}), [sortKey, sortDir]);
  const sorted = [...rows].sort((a, b) => {
    const [x, y] = [a[sort.key ?? ''], b[sort.key ?? '']];
    const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''));
    return sort.dir === 'desc' ? -order : order;
  });
  return <Grade {...rest} rows={sort.key ? sorted : rows} {...(sort.key ? {sortKey: sort.key} : {})} sortDir={sort.dir}
    onSort={(key, dir) => { setSort({key, dir}); onSort?.(key, dir); }} />;
}

export const Default: Story = {render: (args) => <SortedGrade {...args} />};

/** The header press changes the order of the rows, not only the caret (PR #8 N10). */
export const SortsRows: Story = {
  tags: ['!autodocs'],
  render: Default.render!,
  play: async ({canvas}) => {
    const firstRow = () => canvas.getAllByRole('row')[1]!.textContent;
    const before = firstRow();
    await userEvent.click(canvas.getByRole('columnheader', {name: /^Revenue/}));
    await waitFor(() => expect(firstRow()).not.toBe(before));
  },
};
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

/** Heat and bar cells paint above the row's state layer, so their tint, track and number are not washed by it. */
export const StateLayerUnderHeatAndBar: Story = {
  args: {onRowPress: fn()},
  parameters: {a11y: {test: 'error'}},
  play: async ({canvasElement}) => {
    const row = canvasElement.querySelectorAll<HTMLElement>('[role="row"]')[1]!;
    /* The heat tint looks like a layer to `findStateLayers`, so the row's layer is the one hovering adds. */
    const atRest = findStateLayers(row);
    await userEvent.hover(row);
    await waitFor(() => expect(findStateLayers(row)).toHaveLength(atRest.length + 1));
    const layer = findStateLayers(row).find((n) => !atRest.includes(n)) as HTMLElement;
    await waitFor(() => expect(Number(getComputedStyle(layer).opacity)).toBeCloseTo(state.hover, 2));
    /* Hit testing follows paint order but skips click-through nodes, so the layer and the tint are made hittable to ask what is on top. */
    const through = [row, ...row.querySelectorAll<HTMLElement>('*')].filter((n) => getComputedStyle(n).pointerEvents === 'none');
    const styles = through.map((n) => n.style.cssText);
    /* react-native-web sets `pointer-events: none !important`. */
    through.forEach((n) => { n.style.setProperty('pointer-events', 'auto', 'important'); });
    try {
      const drawn = gradeColumns.flatMap((c, i) => (c.render === 'bar' || c.render === 'heat' ? [row.querySelectorAll('[role="cell"]')[i]!] : []));
      expect(drawn).toHaveLength(2);
      for (const cell of drawn) {
        cell.scrollIntoView({block: 'center', inline: 'center'});
        for (const part of cell.querySelectorAll('*')) {
          const r = part.getBoundingClientRect();
          const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          expect(top).not.toBe(layer);
          expect(cell.contains(top)).toBe(true);
          /* The layer is under the point as well, so the check above is about paint order. */
          expect(document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2)).toContain(layer);
        }
      }
    } finally {
      through.forEach((n, i) => { n.style.cssText = styles[i]!; });
    }
    await userEvent.unhover(row);
  },
};

/** The sideways scroller sits outside the table, so the table owns its rows directly (PR #28 N6). */
export const TableOwnsItsRows: Story = {
  tags: ['!autodocs'],
  render: Narrow.render!,
  parameters: {a11y: {test: 'error'}},
  play: async ({canvas}) => {
    const table = canvas.getByRole('table');
    for (let el = canvas.getAllByRole('row')[0]!.parentElement!; el !== table; el = el.parentElement!) {
      await expect(getComputedStyle(el).overflowX).not.toMatch(/auto|scroll/);
    }
  },
};
