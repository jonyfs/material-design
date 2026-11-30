import posModule from './pos-core';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export type Cat = 'Starters' | 'Mains' | 'Desserts' | 'Drinks';
export interface Item { id: string; name: string; cat: Cat; price: number; prep: number }
export interface Line { itemId: string; qty: number }
export type Kitchen = 'none' | 'cooking' | 'ready' | 'served';
export interface Order {
  id: string; tableId: string; guests: number; lines: Line[]; discountPct: number; tipPct: number;
  status: 'open' | 'paid' | 'void'; kitchen: Kitchen; readyAt: number | null; paid: number;
}
export interface Table { id: string; name: string; seats: number }
export interface Interval { start: string; end: string }
export interface DayHours { open: boolean; intervals: Interval[] }

type Tot = {subtotal: number; discount: number; tax: number; tip: number; total: number};
/** The pure core with its types spelled out (the module is plain JavaScript). */
export const pos = unwrap<typeof posModule>(posModule) as unknown as Omit<typeof posModule, 'setQty' | 'subtotal' | 'totals' | 'tableState' | 'weeklyHours' | 'splitBill' | 'cutAtHour' | 'restoreLine' | 'reopenVoid'> & {
  setQty(lines: Line[], itemId: string, qty: number): Line[];
  subtotal(lines: Line[], menu: Item[]): number;
  totals(o: {lines: Line[]; menu: Item[]; discountPct?: number; tipPct?: number; taxBp?: number}): Tot;
  tableState(o: Order | null | undefined): 'free' | 'ordering' | 'cooking' | 'ready' | 'dining';
  weeklyHours(d: DayHours[]): number;
  splitBill(total: number, n: number): number[];
  cutAtHour<T>(s: T[], hour: number): T[];
  restoreLine(lines: Line[], r: {line: Line; index: number}): Line[] | null;
  reopenVoid(orders: Order[], id: string): Order[] | null;
};

export const TAX_BP = 825;
export const CATS: Cat[] = ['Starters', 'Mains', 'Desserts', 'Drinks'];
export const menu: Item[] = [
  {id: 'm1', name: 'Charred leek salad', cat: 'Starters', price: 950, prep: 6},
  {id: 'm2', name: 'Lentil soup', cat: 'Starters', price: 800, prep: 5},
  {id: 'm3', name: 'Crispy flatbread', cat: 'Starters', price: 750, prep: 7},
  {id: 'm4', name: 'Roast chicken', cat: 'Mains', price: 2200, prep: 20},
  {id: 'm5', name: 'Mushroom risotto', cat: 'Mains', price: 1850, prep: 16},
  {id: 'm6', name: 'Grilled trout', cat: 'Mains', price: 2400, prep: 14},
  {id: 'm7', name: 'Herb gnocchi', cat: 'Mains', price: 1750, prep: 12},
  {id: 'm8', name: 'Lemon tart', cat: 'Desserts', price: 850, prep: 3},
  {id: 'm9', name: 'Chocolate pot', cat: 'Desserts', price: 900, prep: 3},
  {id: 'm10', name: 'Sparkling water', cat: 'Drinks', price: 350, prep: 1},
  {id: 'm11', name: 'House lemonade', cat: 'Drinks', price: 450, prep: 2},
  {id: 'm12', name: 'Cold brew', cat: 'Drinks', price: 500, prep: 2},
];

export const tables: Table[] = [
  {id: 't1', name: 'Table 1', seats: 2}, {id: 't2', name: 'Table 2', seats: 2}, {id: 't3', name: 'Table 3', seats: 4}, {id: 't4', name: 'Table 4', seats: 4},
  {id: 't5', name: 'Table 5', seats: 4}, {id: 't6', name: 'Table 6', seats: 6}, {id: 't7', name: 'Table 7', seats: 6}, {id: 't8', name: 'Bar', seats: 8},
];

export const orders: Order[] = [
  {id: 'o1', tableId: 't2', guests: 2, lines: [{itemId: 'm1', qty: 1}, {itemId: 'm5', qty: 2}], discountPct: 0, tipPct: 15, status: 'open', kitchen: 'none', readyAt: null, paid: 0},
  {id: 'o2', tableId: 't4', guests: 4, lines: [{itemId: 'm4', qty: 2}, {itemId: 'm10', qty: 4}], discountPct: 0, tipPct: 18, status: 'open', kitchen: 'ready', readyAt: null, paid: 0},
  {id: 'o3', tableId: 't6', guests: 5, lines: [{itemId: 'm3', qty: 2}, {itemId: 'm6', qty: 3}, {itemId: 'm8', qty: 2}], discountPct: 10, tipPct: 20, status: 'open', kitchen: 'served', readyAt: null, paid: 0},
];

/** Sales per opening hour (11:00 to 22:00) in cents, and order counts, from earlier service. The demo clock stops at 19:30. */
export const DEMO_HOUR = 19;
export const OPEN_HOUR = 11;
export const HOURS = Array.from({length: 12}, (_, i) => `${String(OPEN_HOUR + i).padStart(2, '0')}`);
export const BASE_SALES = [42000, 118000, 164000, 96000, 54000, 61000, 88000, 152000, 0, 0, 0, 0].map((v, i) => (i === 8 ? 131000 : v));
export const BASE_ORDERS = [6, 17, 24, 13, 8, 9, 12, 21, 18, 0, 0, 0];
export const BASE_MIX: Record<Cat, number> = {Starters: 64, Mains: 118, Desserts: 41, Drinks: 97};
export const BASE_TOP: [string, number][] = [['Roast chicken', 34], ['Mushroom risotto', 29], ['Grilled trout', 22], ['House lemonade', 41], ['Lemon tart', 19]];

const day = (open: boolean, ...iv: [string, string][]): DayHours => ({open, intervals: iv.map(([start, end]) => ({start, end}))});
export const initialHours: DayHours[] = [day(true, ['11:00', '22:00']), day(true, ['11:00', '22:00']), day(true, ['11:00', '22:00']), day(true, ['11:00', '22:00']), day(true, ['11:00', '23:00']), day(true, ['10:00', '23:00']), day(false)];

export interface PosState {
  orders: Order[]; off: Record<string, boolean>; hours: DayHours[];
  seq: {order: number};
  floorFilter: string; orderTab: string; menuCat: string; menuOrder: string; reportLoading: boolean;
  /** One toast slot for the order screen: the newest action replaces the older one and its Undo. */
  toast: {kind: 'line'; orderId: string; line: Line; index: number} | {kind: 'void'; orderId: string} | null;
  /** Real-time kitchen timers started by Fire: order id to end time in ms. */
}
export const initialState: PosState = {
  orders, off: {}, hours: initialHours, seq: {order: orders.length}, floorFilter: 'all', orderTab: 'open', menuCat: 'Mains', menuOrder: '', reportLoading: false,
  toast: null,
};

export const itemOf = (id: string) => menu.find((m) => m.id === id);
export const money = (c: number) => pos.formatCents(c);
export const tableOf = (id: string) => tables.find((t) => t.id === id)!;
export const orderTotals = (o: Order) => pos.totals({lines: o.lines, menu, discountPct: o.discountPct, tipPct: o.tipPct, taxBp: TAX_BP});
