/* Pure energy logic: tariffs, hourly usage, aggregation, budget. Deterministic; no clock. */
const fx = require('../_shared/fixtures-core');

const CATEGORIES = ['Heating', 'Cooling', 'Appliances', 'Lighting', 'Electronics'];
const DEVICES = [
  {id: 'd1', name: 'Heat pump', room: 'Living room', category: 'Heating', watts: 1800, on: true, peak: [6, 8, 18, 22]},
  {id: 'd2', name: 'Window cooler', room: 'Bedroom', category: 'Cooling', watts: 900, on: true, peak: [13, 17]},
  {id: 'd3', name: 'Dishwasher', room: 'Kitchen', category: 'Appliances', watts: 1300, on: true, peak: [19, 21]},
  {id: 'd4', name: 'Washer', room: 'Utility', category: 'Appliances', watts: 700, on: true, peak: [9, 11]},
  {id: 'd5', name: 'Ceiling lights', room: 'Living room', category: 'Lighting', watts: 120, on: true, peak: [18, 23]},
  {id: 'd6', name: 'Desk lights', room: 'Office', category: 'Lighting', watts: 60, on: true, peak: [9, 17]},
  {id: 'd7', name: 'Media wall', room: 'Living room', category: 'Electronics', watts: 400, on: true, peak: [19, 23]},
  {id: 'd8', name: 'Workstation', room: 'Office', category: 'Electronics', watts: 350, on: true, peak: [9, 17]},
];

function rateAt(plan, hour) {
  if (plan === 'flat') return 0.2;
  if (hour >= 22 || hour < 6) return 0.12;
  if (hour >= 17 && hour < 21) return 0.34;
  return 0.22;
}

const sum = (a) => a.reduce((s, v) => s + v, 0);
const r2 = (v) => Math.round(v * 100) / 100;

/** kWh per hour for one day offset (0 = today, -1 = yesterday...). Devices that are off contribute nothing. */
function hourlyKwh(devices, dayOffset) {
  const out = Array(24).fill(0);
  for (const d of devices) {
    if (!d.on) continue;
    const r = fx.rng(`${d.id}:${dayOffset}`);
    for (let h = 0; h < 24; h++) {
      let active = 0.08;
      for (let i = 0; i < d.peak.length; i += 2) if (h >= d.peak[i] && h < d.peak[i + 1]) active = 0.8;
      out[h] += (d.watts / 1000) * active * (0.8 + r() * 0.4);
    }
  }
  return out.map(r2);
}

function costOf(kwh, plan) { return r2(kwh.reduce((s, v, h) => s + v * rateAt(plan, h), 0)); }

function windowKwh(kwh, [from, to]) {
  const a = Math.max(0, Math.min(from, to)), b = Math.min(23, Math.max(from, to));
  return r2(sum(kwh.slice(a, b + 1)));
}

/** Per-category hourly series, skipping hidden categories. */
function byCategory(devices, dayOffset, hidden) {
  return CATEGORIES.filter((c) => !hidden.includes(c)).map((c) => ({
    label: c,
    data: hourlyKwh(devices.filter((d) => d.category === c), dayOffset),
  }));
}

/** day = 24 hourly values, week = 7 daily totals, month = 30 daily totals (ending today). */
function rangeSeries(devices, range) {
  if (range === 'day') return hourlyKwh(devices, 0);
  const n = range === 'week' ? 7 : 30;
  return Array.from({length: n}, (_, i) => r2(sum(hourlyKwh(devices, -(n - 1 - i)))));
}

function budgetState(spent, budget) {
  if (!(budget > 0)) return 'none';
  const f = spent / budget;
  return f >= 1 ? 'over' : f >= 0.8 ? 'warn' : 'ok';
}

function parseBudget(text) {
  const t = String(text).trim();
  const v = Number(t);
  return t !== '' && Number.isFinite(v) && v > 0 ? v : null;
}

function daysLeft(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.max(0, Math.round((Date.UTC(y, m - 1, d) - Date.UTC(2026, 5, 15)) / 86400000));
}

/** The demo clock reads 09:00, so "today so far" covers the nine finished hours, 0 to 8. */
const NOW_HOUR = 9;
const untilNow = (kwh) => kwh.slice(0, NOW_HOUR);
function forecastPeak(kwh) { const kw = Math.max(...kwh); return {hour: kwh.indexOf(kw), kw}; }

module.exports = {NOW_HOUR, untilNow, forecastPeak, CATEGORIES, DEVICES, rateAt, sum, r2, hourlyKwh, costOf, windowKwh, byCategory, rangeSeries, budgetState, parseBudget, daysLeft};
