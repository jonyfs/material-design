import LogicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
const raw = unwrap<typeof LogicModule>(LogicModule);
export interface Candle { o: number; h: number; l: number; c: number; label: string }
export interface Inst { code: string; name: string; sector: string; base: number; vol: number; drift: number }
/** The pure logic with the lookups typed as non-null (every code comes from INSTRUMENTS). */
export const L = {...raw, find: (code: string) => raw.find(code) as Inst, candles: (code: string, n: number) => raw.candles(code, n) as Candle[]};

export const DEMO_NOTE = 'Demo data, not financial advice. Every price and order here is simulated; nothing is traded.';

export interface Order { id: string; side: 'buy' | 'sell'; code: string; qty: number; type: 'market' | 'limit'; px: number; status: 'filled' | 'cancelled' }

export interface S {
  cash: number;
  holdings: Record<string, number>;
  orders: Order[];
  watch: string[];
  span: '1W' | '1M' | '3M';
  sortKey: string;
  sortDir: 'asc' | 'desc';
  mKey: string;
  mDir: 'asc' | 'desc';
  sector: string;
  priceBand: [number, number];
  palette: boolean;
  query: string;
  trade: {code: string; side: 'buy' | 'sell'; qty: number; type: 'market' | 'limit'; limit: string};
  review: boolean;
  tradeErrors: string[];
  lastOrder: string | null;
  filter: 'all' | 'buy' | 'sell' | 'cancelled';
  candleSpan: '2W' | '1M' | '3M';
  dismissedWatch: string | null;
}

export const initialState: S = {
  cash: 25000,
  holdings: {'CW-01': 20, 'CW-03': 15, 'CW-05': 40, 'CW-07': 10},
  orders: [
    {id: 'o1', side: 'buy', code: 'CW-01', qty: 20, type: 'market', px: L.price('CW-01'), status: 'filled'},
    {id: 'o2', side: 'buy', code: 'CW-05', qty: 40, type: 'limit', px: L.price('CW-05'), status: 'filled'},
    {id: 'o3', side: 'sell', code: 'CW-02', qty: 8, type: 'market', px: L.price('CW-02'), status: 'filled'},
  ],
  watch: ['CW-02', 'CW-04', 'CW-08'], span: '1M', sortKey: 'value', sortDir: 'desc', mKey: 'price', mDir: 'desc', sector: 'All', priceBand: [0, 220], palette: false, query: '',
  trade: {code: 'CW-02', side: 'buy', qty: 5, type: 'market', limit: ''}, review: false, tradeErrors: [], lastOrder: null, filter: 'all', candleSpan: '1M', dismissedWatch: null,
};

export const SPAN_DAYS = {'1W': 7, '1M': 30, '3M': 90} as const;
export const CANDLE_DAYS = {'2W': 14, '1M': 30, '3M': 60} as const;
export const pct = (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(2)}%`;
export const usd = (v: number) => `$${v.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
export const ret90 = (code: string) => { const c = L.candles(code, 90); return (c[89].c - c[0].o) / c[0].o; };
export const volatility = (code: string) => { const c = L.candles(code, 90); return Math.sqrt(L.sum(c.map((x) => ((x.c - x.o) / x.o) ** 2)) / 90); };

/** Reverse a filled order: refused when it would leave negative holdings or cash. A reversed order is never reversed twice. */
export function reverseOrder(s: S, id: string): {patch?: Partial<S>; error?: string} {
  const o = s.orders.find((x) => x.id === id);
  if (!o || o.status === 'cancelled') return {error: 'This order is already reversed.'};
  const error = L.canRevert(s, o, o.px);
  if (error) return {error};
  const back = L.revertOrder(s, o, o.px);
  return {patch: {...back, orders: s.orders.map((x) => (x.id === id ? {...x, status: 'cancelled' as const} : x)), lastOrder: s.lastOrder === id ? null : s.lastOrder}};
}
export const nextOrderId = (orders: Order[]) => `o${orders.reduce((m, x) => Math.max(m, Number(x.id.slice(1))), 0) + 1}`;
