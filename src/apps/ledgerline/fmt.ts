/** Display formatting. The engine keeps integer cents and minutes; only the screens turn them into text. */
const ANCHOR = Date.UTC(2026, 5, 15, 9, 0);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const usd = (cents: number): string => {
  const neg = cents < 0;
  const n = Math.abs(Math.round(cents));
  const whole = Math.floor(n / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}$${whole}.${String(n % 100).padStart(2, '0')}`;
};
/** Short money for chart labels: $12.3k. */
export const usdShort = (cents: number): string => {
  const d = cents / 100;
  const a = Math.abs(d);
  return `${d < 0 ? '-' : ''}$${a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(1)}k` : a.toFixed(0)}`;
};
const date = (clock: number) => new Date(ANCHOR + clock * 60000);
export const dayLabel = (clock: number) => { const d = date(clock); return `${DOW[d.getUTCDay()]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}`; };
export const timeLabel = (clock: number) => { const d = date(clock); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
export const stamp = (clock: number) => `${dayLabel(clock)} ${timeLabel(clock)}`;
export const isoDay = (clock: number) => date(clock).toISOString().slice(0, 10);
export const isoTime = (clock: number) => date(clock).toISOString();
export const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round((a / b) * 100));
/** Parses "12.50" into 1250 cents. Rejects anything that is not a finite, capped, non-negative amount with at most two decimals. */
export function parseCents(text: string, max = 1e10): number | null {
  const t = text.trim().replace(/^\$/, '').replace(/,/g, '');
  if (!/^\d{1,12}(\.\d{1,2})?$/.test(t)) return null;
  const c = Math.round(Number(t) * 100);
  return Number.isSafeInteger(c) && c <= max ? c : null;
}
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
