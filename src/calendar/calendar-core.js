/**
 * Calendar core — pure date, recurrence, layout and parsing logic behind `Calendar`.
 *
 * No React, no DOM: everything here is a function of its arguments, so it runs in a Web Worker, in
 * Node for tests, or on a server that pre-computes a range. It is an ES module: the default export is the
 * whole engine and every member is also a named export. It cannot be loaded as a classic `<script>`.
 *
 * Model. A DAY KEY is 'YYYY-MM-DD' — a calendar date with no time zone, used for all-day events,
 * grid columns and buckets. An INSTANT is epoch ms. `zoned` / `fromZoned` move between the two in an
 * IANA zone through `Intl`, which is the only correct source of offsets (DST rules change by decree).
 */
/* eslint-disable no-bitwise */
const CalendarCore = (() => {
  const MIN = 60000;
  const HOUR = 3600000;
  const DAY = 86400000;

  /* ── day keys (calendar dates, zone-free) ───────────────────────────────── */
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  const keyFromParts = (y, m, d) => `${pad(y, 4)}-${pad(m + 1)}-${pad(d)}`;
  const parseKey = k => [+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)];
  const keyToUTC = k => { const [y, m, d] = parseKey(k); return Date.UTC(y, m, d); };
  const utcToKey = ms => { const t = new Date(ms); return keyFromParts(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()); };
  const addDays = (k, n) => utcToKey(keyToUTC(k) + n * DAY);
  const diffDays = (a, b) => Math.round((keyToUTC(b) - keyToUTC(a)) / DAY);
  const weekday = k => new Date(keyToUTC(k)).getUTCDay();
  const startOfWeek = (k, weekStart = 0) => addDays(k, -((weekday(k) - weekStart + 7) % 7));
  const daysInMonth = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const isKey = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

  function addMonths(k, n) {
    const [y, m, d] = parseKey(k);
    const t = m + n;
    const ny = y + Math.floor(t / 12);
    const nm = ((t % 12) + 12) % 12;
    return keyFromParts(ny, nm, Math.min(d, daysInMonth(ny, nm)));
  }

  function isoWeek(k) {
    const t = keyToUTC(k);
    const wd = (new Date(t).getUTCDay() + 6) % 7; // Mon = 0
    const thursday = t + (3 - wd) * DAY;
    const y = new Date(thursday).getUTCFullYear();
    return 1 + Math.floor((thursday - Date.UTC(y, 0, 1)) / (7 * DAY));
  }

  /* ── time zones ─────────────────────────────────────────────────────────── */
  const fmtCache = new Map();
  function partsFormatter(tz) {
    let f = fmtCache.get(tz);
    if (!f) {
      f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
      fmtCache.set(tz, f);
    }
    return f;
  }
  const offCache = new Map();
  /** Offset of `tz` at instant `ms`, in minutes (local = UTC + offset). Cached per 15-minute bucket. */
  function tzOffset(ms, tz) {
    if (!tz || tz === 'UTC') return 0;
    const bucket = tz + '|' + Math.floor(ms / (15 * MIN));
    const hit = offCache.get(bucket);
    if (hit !== undefined) return hit;
    const p = {};
    for (const x of partsFormatter(tz).formatToParts(new Date(ms))) p[x.type] = x.value;
    const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
    const off = Math.round((asUTC - (ms - (ms % 1000 + 1000) % 1000)) / MIN);
    if (offCache.size > 50000) offCache.clear();
    offCache.set(bucket, off);
    return off;
  }
  /** Wall-clock parts of an instant in a zone. `m` is 0-based, `wd` 0 = Sunday. */
  function zoned(ms, tz) {
    const t = new Date(ms + tzOffset(ms, tz) * MIN);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes(), s: t.getUTCSeconds(), wd: t.getUTCDay() };
  }
  /**
   * Wall clock → instant. A time that does not exist (spring-forward gap) resolves FORWARD by the gap;
   * a time that happens twice (fall-back) resolves to the EARLIER instant — Temporal's 'compatible'.
   */
  function fromZoned(y, m, d, h = 0, mi = 0, tz) {
    const local = Date.UTC(y, m, d, h, mi);
    if (!tz || tz === 'UTC') return local;
    const o1 = tzOffset(local - DAY, tz);
    const o2 = tzOffset(local + DAY, tz);
    const ok = t => { const z = zoned(t, tz); return z.h === ((h % 24) + 24) % 24 && z.mi === mi && z.d === new Date(local).getUTCDate(); };
    const c1 = local - o1 * MIN;
    const c2 = local - o2 * MIN;
    const v1 = ok(c1); const v2 = ok(c2);
    if (v1 && v2) return Math.min(c1, c2);
    if (v1) return c1;
    if (v2) return c2;
    return c1; // gap: pre-transition offset lands after the gap
  }
  const keyOf = (ms, tz) => { const z = zoned(ms, tz); return keyFromParts(z.y, z.m, z.d); };
  const dayStart = (k, tz) => { const [y, m, d] = parseKey(k); return fromZoned(y, m, d, 0, 0, tz); };
  const minutesIntoDay = (ms, tz) => { const z = zoned(ms, tz); return z.h * 60 + z.mi; };

  /* ── views ──────────────────────────────────────────────────────────────── */
  /** The day keys a view shows around `date`. */
  function viewDays(view, date, o = {}) {
    const ws = o.weekStart ?? 0;
    const range = (from, n) => Array.from({ length: n }, (_, i) => addDays(from, i));
    switch (view) {
      case 'day': return [date];
      case 'days': return range(date, o.days || 3);
      case 'workweek': return range(startOfWeek(date, 1), 5);
      case 'week': {
        const days = range(startOfWeek(date, ws), 7);
        return o.hideWeekends ? days.filter(k => weekday(k) % 6 !== 0) : days;
      }
      case 'month': {
        const [y, m] = parseKey(date);
        return range(startOfWeek(keyFromParts(y, m, 1), ws), 42);
      }
      case 'year': {
        const [y] = parseKey(date);
        return range(keyFromParts(y, 0, 1), diffDays(keyFromParts(y, 0, 1), keyFromParts(y + 1, 0, 1)));
      }
      default: return [date];
    }
  }
  /** Move `date` by `n` periods of `view`. Month/year clamp the day (Jan 31 + 1 month = Feb 28). */
  function shiftDate(view, date, n, o = {}) {
    switch (view) {
      case 'day': return addDays(date, n);
      case 'days': return addDays(date, n * (o.days || 3));
      case 'week': case 'workweek': return addDays(date, 7 * n);
      case 'month': return addMonths(date, n);
      case 'year': return addMonths(date, 12 * n);
      case 'list': return addMonths(date, n);
      case 'timeline': return addDays(date, n);
      default: return addDays(date, n);
    }
  }

  /* ── normalisation ──────────────────────────────────────────────────────── */
  function toMs(v) {
    if (v == null) return NaN;
    if (typeof v === 'number') return v;
    if (v instanceof Date) return v.getTime();
    return Date.parse(v);
  }
  /**
   * Event in, occurrence-ready record out: `startMs`/`endMs` instants, `startKey`/`endKey` (end
   * EXCLUSIVE) day keys, `allDay`. Inputs stay on the record (`...ev`) so render props see them.
   */
  function normalize(ev, tz) {
    let allDay = !!ev.allDay;
    if (isKey(ev.start) && !ev.end) allDay = true;
    if (isKey(ev.start) && isKey(ev.end)) allDay = true;
    if (allDay) {
      const sk = isKey(ev.start) ? ev.start : keyOf(toMs(ev.start), tz);
      let ek = ev.end ? (isKey(ev.end) ? ev.end : keyOf(toMs(ev.end), tz)) : addDays(sk, 1);
      if (ek <= sk) ek = addDays(sk, 1);
      return { ...ev, key: ev.key || String(ev.id), allDay: true, startKey: sk, endKey: ek, startMs: dayStart(sk, tz), endMs: dayStart(ek, tz) };
    }
    const s = toMs(ev.start);
    let e = toMs(ev.end);
    if (!(e > s)) e = s + 30 * MIN;
    const ek = keyOf(e - 1, tz);
    return { ...ev, key: ev.key || String(ev.id), allDay: false, startMs: s, endMs: e, startKey: keyOf(s, tz), endKey: addDays(ek, 1) };
  }

  /* ── recurrence (RFC 5545 subset) ───────────────────────────────────────── */
  const WD = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  function parseRRule(str) {
    if (!str) return null;
    if (typeof str === 'object') return str;
    const r = { freq: 'DAILY', interval: 1 };
    for (const part of String(str).replace(/^RRULE:/i, '').split(';')) {
      const [k, v] = part.split('=');
      if (!v) continue;
      const K = k.toUpperCase();
      if (K === 'FREQ') r.freq = v.toUpperCase();
      else if (K === 'INTERVAL') r.interval = Math.max(1, +v);
      else if (K === 'COUNT') r.count = +v;
      else if (K === 'UNTIL') {
        const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?/.exec(v);
        if (m) r.until = m[4] ? { ms: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]), utc: !!m[7], key: `${m[1]}-${m[2]}-${m[3]}` } : { key: `${m[1]}-${m[2]}-${m[3]}` };
      } else if (K === 'BYDAY') r.byday = v.split(',').map(x => { const m = /^([+-]?\d+)?([A-Z]{2})$/i.exec(x.trim()); return m ? { n: m[1] ? +m[1] : 0, wd: WD.indexOf(m[2].toUpperCase()) } : null; }).filter(Boolean);
      else if (K === 'BYMONTHDAY') r.bymonthday = v.split(',').map(Number);
      else if (K === 'BYMONTH') r.bymonth = v.split(',').map(x => +x - 1);
      else if (K === 'BYSETPOS') r.bysetpos = v.split(',').map(Number);
      else if (K === 'WKST') r.wkst = WD.indexOf(v.toUpperCase());
    }
    return r;
  }

  /** Candidate day keys of one month for MONTHLY/YEARLY rules. */
  function monthCandidates(y, m, r, dtDay) {
    const n = daysInMonth(y, m);
    let days;
    if (r.bymonthday) days = r.bymonthday.map(d => (d < 0 ? n + 1 + d : d)).filter(d => d >= 1 && d <= n);
    if (r.byday) {
      const byWd = [];
      for (const { n: ord, wd } of r.byday) {
        const all = [];
        for (let d = 1; d <= n; d++) if (new Date(Date.UTC(y, m, d)).getUTCDay() === wd) all.push(d);
        if (!ord) byWd.push(...all);
        else { const pick = ord > 0 ? all[ord - 1] : all[all.length + ord]; if (pick) byWd.push(pick); }
      }
      days = days ? days.filter(d => byWd.includes(d)) : byWd;
    }
    if (!days) days = dtDay <= n ? [dtDay] : [];
    days = [...new Set(days)].sort((a, b) => a - b);
    if (r.bysetpos) days = r.bysetpos.map(p => (p > 0 ? days[p - 1] : days[days.length + p])).filter(Boolean).sort((a, b) => a - b);
    return days.map(d => keyFromParts(y, m, d));
  }

  /**
   * Occurrences of a normalised event that START in [fromMs, toMs) — plus ones started earlier that are
   * still running. Walks rule periods, but jumps straight to the window for DAILY/WEEKLY without COUNT,
   * so a daily stand-up created ten years ago costs the same as one created yesterday.
   */
  function expand(ev, winFrom, winTo, tz, overrides) {
    const r = parseRRule(ev.rrule);
    const dur = ev.endMs - ev.startMs;
    if (!r) return ev.endMs > winFrom && ev.startMs < winTo ? [ev] : [];
    const etz = ev.timeZone || tz;
    const z = ev.allDay ? null : zoned(ev.startMs, etz);
    const dtKey = ev.allDay ? ev.startKey : keyFromParts(z.y, z.m, z.d);
    const [dy, dm, dd] = parseKey(dtKey);
    const spanDays = ev.allDay ? diffDays(ev.startKey, ev.endKey) : 0;
    const ex = new Set((ev.exdates || []).map(x => (isKey(x) ? x : ev.allDay ? keyOf(toMs(x), etz) : String(toMs(x)))));
    const untilKey = r.until ? (r.until.ms != null && !ev.allDay ? keyOf(r.until.ms, etz) : r.until.key) : null;
    const startOf = k => (ev.allDay ? dayStart(k, tz) : (() => { const [y, m, d] = parseKey(k); return fromZoned(y, m, d, z.h, z.mi, etz); })());
    const out = [];
    let count = 0;
    let done = false;
    const lookback = Math.max(dur, spanDays * DAY) + DAY;
    const winFromKey = keyOf(winFrom - lookback, tz);
    const winToKey = keyOf(winTo, tz);
    const emit = k => {
      if (k < dtKey) return;
      if (untilKey && k > untilKey) { done = true; return; }
      if (r.count && count >= r.count) { done = true; return; }
      count++;
      if (k > winToKey) { done = true; return; }
      if (k < winFromKey) return;
      const s = startOf(k);
      if (r.until && r.until.ms != null && !ev.allDay && s > r.until.ms) { done = true; return; }
      const exKey = ev.allDay ? k : String(s);
      if (ex.has(exKey)) return;
      const occKey = `${ev.key}::${k}`;
      const ov = overrides && overrides.get(occKey);
      if (ov) { if (ov.status !== 'cancelled' && ov.endMs > winFrom && ov.startMs < winTo) out.push(ov); return; }
      const e = ev.allDay ? dayStart(addDays(k, spanDays || 1), tz) : s + dur;
      if (e <= winFrom || s >= winTo) return;
      out.push({ ...ev, key: occKey, recurringId: ev.key, originalStart: ev.allDay ? k : s, startMs: s, endMs: e, startKey: k, endKey: ev.allDay ? addDays(k, spanDays || 1) : addDays(keyOf(e - 1, tz), 1) });
    };
    const iv = r.interval;
    let guard = 0;
    if (r.freq === 'DAILY') {
      let k = dtKey;
      if (!r.count && winFromKey > dtKey) k = addDays(dtKey, Math.floor(diffDays(dtKey, winFromKey) / iv) * iv);
      while (!done && guard++ < 20000) {
        const [, m, d] = parseKey(k);
        const okM = !r.bymonth || r.bymonth.includes(m);
        const okWd = !r.byday || r.byday.some(b => b.wd === weekday(k));
        const okMd = !r.bymonthday || r.bymonthday.includes(d);
        if (okM && okWd && okMd) emit(k);
        k = addDays(k, iv);
      }
    } else if (r.freq === 'WEEKLY') {
      const wkst = r.wkst ?? 1;
      let week = startOfWeek(dtKey, wkst);
      if (!r.count && winFromKey > week) week = addDays(week, Math.floor(diffDays(week, winFromKey) / (7 * iv)) * 7 * iv);
      const wds = (r.byday && r.byday.length ? r.byday.map(b => b.wd) : [weekday(dtKey)]);
      const offs = [...new Set(wds.map(w => (w - wkst + 7) % 7))].sort((a, b) => a - b);
      while (!done && guard++ < 20000) {
        for (const o of offs) { if (done) break; emit(addDays(week, o)); }
        week = addDays(week, 7 * iv);
      }
    } else if (r.freq === 'MONTHLY') {
      let y = dy; let m = dm;
      while (!done && guard++ < 5000) {
        if (!r.bymonth || r.bymonth.includes(m)) for (const k of monthCandidates(y, m, r, dd)) { if (done) break; emit(k); }
        m += iv; y += Math.floor(m / 12); m %= 12;
      }
    } else if (r.freq === 'YEARLY') {
      let y = dy;
      const months = r.bymonth || [dm];
      while (!done && guard++ < 1000) {
        for (const m of months) {
          const rr = (r.byday || r.bymonthday) ? r : { ...r, bymonthday: [dd] };
          for (const k of monthCandidates(y, m, rr, dd)) { if (done) break; emit(k); }
        }
        y += iv;
      }
    }
    return out;
  }

  const WD_PT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  const WD_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  /** Human sentence for a rule, pt-BR or en. */
  function describeRRule(str, locale = 'pt-BR') {
    const r = parseRRule(str);
    if (!r) return '';
    const pt = !/^en/i.test(locale);
    const names = pt ? WD_PT : WD_EN;
    const weekdaysOnly = r.byday && r.byday.length === 5 && [1, 2, 3, 4, 5].every(w => r.byday.some(b => b.wd === w));
    let s;
    const unit = { DAILY: pt ? ['Diário', 'dias'] : ['Daily', 'days'], WEEKLY: pt ? ['Semanal', 'semanas'] : ['Weekly', 'weeks'], MONTHLY: pt ? ['Mensal', 'meses'] : ['Monthly', 'months'], YEARLY: pt ? ['Anual', 'anos'] : ['Yearly', 'years'] }[r.freq] || ['', ''];
    s = r.interval > 1 ? (pt ? `A cada ${r.interval} ${unit[1]}` : `Every ${r.interval} ${unit[1]}`) : unit[0];
    if (r.bysetpos && r.bysetpos[0] === -1 && weekdaysOnly) s += pt ? ': último dia útil' : ': last weekday';
    else if (r.byday && r.freq === 'DAILY' && weekdaysOnly) s = pt ? 'Dias úteis' : 'Weekdays';
    else if (r.byday) {
      const ord = n => (n === -1 ? (pt ? 'último ' : 'last ') : n > 0 ? `${n}º ` : '');
      s += ': ' + r.byday.map(b => ord(b.n) + names[b.wd]).join(', ');
    } else if (r.bymonthday) s += pt ? `: dia ${r.bymonthday.map(d => (d === -1 ? 'último' : d)).join(', ')}` : `: day ${r.bymonthday.join(', ')}`;
    if (r.count) s += pt ? `, ${r.count} vezes` : `, ${r.count} times`;
    if (r.until) s += pt ? `, até ${r.until.key.split('-').reverse().join('/')}` : `, until ${r.until.key}`;
    return s;
  }

  /* ── index ──────────────────────────────────────────────────────────────── */
  /**
   * Buckets occurrences by every day key they touch. A week view then reads 7 buckets instead of
   * scanning the dataset: build is O(n · days spanned), a query O(events shown).
   */
  function buildIndex(events, fromMs, toMs, tz) {
    const byDay = new Map();
    const all = [];
    const overrides = new Map();
    const masters = [];
    for (const raw of events) {
      if (!raw) continue;
      const ev = raw.startMs != null && raw.key ? raw : normalize(raw, tz);
      if (ev.recurringEventId != null) {
        const ok = ev.originalStart;
        const k = isKey(ok) ? ok : keyOf(toMs_(ok), ev.timeZone || tz);
        overrides.set(`${ev.recurringEventId}::${k}`, ev);
      } else masters.push(ev);
    }
    for (const ev of masters) {
      const occs = ev.rrule ? expand(ev, fromMs, toMs, tz, overrides) : (ev.endMs > fromMs && ev.startMs < toMs && ev.status !== 'cancelled_hidden' ? [ev] : []);
      for (const o of occs) {
        all.push(o);
        let k = o.startKey;
        let guard = 0;
        while (k < o.endKey && guard++ < 400) {
          let b = byDay.get(k);
          if (!b) { b = []; byDay.set(k, b); }
          b.push(o);
          k = addDays(k, 1);
        }
      }
    }
    for (const b of byDay.values()) b.sort(byStart);
    all.sort(byStart);
    return { byDay, all, fromMs, toMs };
  }
  const toMs_ = toMs;

  /**
   * One-time preparation of a whole dataset: normalise once, bucket single events by day once, set
   * recurring masters and their overrides aside. `rangeIndex` then answers any window by reading
   * buckets and expanding only the masters — navigation costs O(what is shown), not O(dataset).
   */
  function prepare(events, tz) {
    const singles = [];
    const masters = [];
    const overrides = new Map();
    for (const raw of events) {
      if (!raw) continue;
      const ev = normalize(raw, tz);
      if (ev.recurringEventId != null) {
        const ok = ev.originalStart;
        overrides.set(`${ev.recurringEventId}::${isKey(ok) ? ok : keyOf(toMs(ok), ev.timeZone || tz)}`, ev);
      } else if (ev.rrule) masters.push(ev);
      else singles.push(ev);
    }
    singles.sort((a, b) => a.startMs - b.startMs);
    const byDay = new Map();
    let maxSpan = 0;
    for (const o of singles) {
      maxSpan = Math.max(maxSpan, o.endMs - o.startMs);
      let k = o.startKey; let guard = 0;
      while (k < o.endKey && guard++ < 400) {
        let b = byDay.get(k);
        if (!b) { b = []; byDay.set(k, b); }
        b.push(o);
        k = addDays(k, 1);
      }
    }
    const starts = singles.map(o => o.startMs);
    return { tz, singles, starts, byDay, masters, overrides, maxSpan, size: singles.length + masters.length };
  }
  const lowerBound = (arr, x) => { let lo = 0; let hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] < x) lo = m + 1; else hi = m; } return lo; };
  /** Index of one window, same shape as `buildIndex` ({byDay, all}). */
  function rangeIndex(P, fromMs, toMsW, tz) {
    const byDay = new Map();
    const all = [];
    const a = lowerBound(P.starts, fromMs - P.maxSpan);
    const b = lowerBound(P.starts, toMsW);
    for (let i = a; i < b; i++) { const o = P.singles[i]; if (o.endMs > fromMs || (o.endMs === o.startMs && o.startMs >= fromMs)) all.push(o); }
    const fromKey = keyOf(fromMs, tz);
    const toKey = keyOf(toMsW - 1, tz);
    for (let k = fromKey, g = 0; k <= toKey && g < 800; k = addDays(k, 1), g++) { const bk = P.byDay.get(k); if (bk) byDay.set(k, bk.slice()); }
    for (const m of P.masters) {
      for (const o of expand(m, fromMs, toMsW, tz, P.overrides)) {
        all.push(o);
        let k = o.startKey; let guard = 0;
        while (k < o.endKey && guard++ < 400) {
          if (k >= fromKey && k <= toKey) { let bk = byDay.get(k); if (!bk) { bk = []; byDay.set(k, bk); } bk.push(o); }
          k = addDays(k, 1);
        }
      }
    }
    for (const bk of byDay.values()) bk.sort(byStart);
    all.sort(byStart);
    return { byDay, all, fromMs, toMs: toMsW };
  }
  const byStart = (a, b) => (a.allDay === b.allDay ? 0 : a.allDay ? -1 : 1) || a.startMs - b.startMs || (b.endMs - b.startMs) - (a.endMs - a.startMs) || (a.key < b.key ? -1 : 1);
  function queryKeys(idx, keys) {
    if (keys.length === 1) return (idx.byDay.get(keys[0]) || []).slice();
    const seen = new Set();
    const out = [];
    for (const k of keys) for (const o of idx.byDay.get(k) || []) if (!seen.has(o.key)) { seen.add(o.key); out.push(o); }
    return out.sort(byStart);
  }
  function countByDay(idx) {
    const m = new Map();
    for (const [k, v] of idx.byDay) m.set(k, v.length);
    return m;
  }

  /* ── layout ─────────────────────────────────────────────────────────────── */
  /**
   * Side-by-side packing for one day column. Returns minutes from the column start (`top`, `height`)
   * and `col`/`span`/`cols`. An event spreads right into columns nothing else in its cluster uses
   * during its time, so a short meeting beside a long one does not stay a sliver.
   * `minMinutes` is the shortest block the caller draws. With `within`, a block stretched past the column's end
   * moves up to stay inside it, and is packed where it is drawn (#371).
   */
  function layoutDay(occs, colStartMs, colEndMs, minMinutes = 20, within = false) {
    const items = occs.map(o => {
      let s = Math.max(o.startMs, colStartMs);
      const e = Math.min(o.endMs, colEndMs);
      let ve = Math.max(e, s + minMinutes * MIN);
      if (within && ve > colEndMs) { s = Math.max(colStartMs, Math.min(s, colEndMs - minMinutes * MIN)); ve = colEndMs; }
      return { occ: o, s, e, ve };
    }).filter(x => x.e > Math.max(x.occ.startMs, colStartMs) || x.occ.startMs === x.occ.endMs).sort((a, b) => a.s - b.s || b.ve - a.ve);
    const out = [];
    let cluster = [];
    let clusterEnd = -Infinity;
    let clusterId = 0;
    const flush = () => {
      if (!cluster.length) return;
      clusterId++;
      const colsEnd = [];
      for (const it of cluster) {
        let c = colsEnd.findIndex(end => end <= it.s);
        if (c === -1) { c = colsEnd.length; colsEnd.push(0); }
        colsEnd[c] = it.ve;
        it.col = c;
      }
      const cols = colsEnd.length;
      const byCol = Array.from({ length: cols }, () => []);
      for (const it of cluster) byCol[it.col].push(it);
      for (const it of cluster) {
        let span = 1;
        for (let c = it.col + 1; c < cols; c++) {
          if (byCol[c].some(o => o.s < it.ve && o.ve > it.s)) break;
          span++;
        }
        out.push({ occ: it.occ, col: it.col, span, cols, cluster: clusterId, top: (it.s - colStartMs) / MIN, height: (it.ve - it.s) / MIN, clipTop: it.occ.startMs < colStartMs, clipBottom: it.occ.endMs > colEndMs });
      }
      cluster = [];
    };
    for (const it of items) {
      if (it.s >= clusterEnd) { flush(); clusterEnd = -Infinity; }
      cluster.push(it);
      clusterEnd = Math.max(clusterEnd, it.ve);
    }
    flush();
    return out;
  }
  /** Lanes for bars across a row of day keys (all-day/multi-day strip, month weeks). */
  function layoutBars(occs, rowKeys) {
    const first = rowKeys[0];
    const last = rowKeys[rowKeys.length - 1];
    const pos = new Map(rowKeys.map((k, i) => [k, i]));
    const col = k => { if (pos.has(k)) return pos.get(k); let i = 0; while (i < rowKeys.length && rowKeys[i] < k) i++; return i; };
    const items = occs.filter(o => o.startKey <= last && o.endKey > first).map(o => {
      const start = o.startKey < first ? 0 : col(o.startKey);
      const endIncl = addDays(o.endKey, -1);
      const end = endIncl > last ? rowKeys.length - 1 : Math.max(start, col(endIncl) - (pos.has(endIncl) ? 0 : 1));
      return { occ: o, start, span: end - start + 1, clipStart: o.startKey < first, clipEnd: endIncl > last };
    }).sort((a, b) => a.start - b.start || b.span - a.span);
    const lanes = [];
    for (const it of items) {
      let l = 0;
      while (lanes[l] && lanes[l].some(r => r.start < it.start + it.span && it.start < r.start + r.span)) l++;
      (lanes[l] = lanes[l] || []).push(it);
      it.lane = l;
    }
    return items;
  }

  /* ── natural language (pt-BR + en) ──────────────────────────────────────── */
  const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const WD_WORDS = [
    ['domingo', 'dom', 'sunday', 'sun'], ['segunda', 'segunda-feira', 'seg', 'monday', 'mon'], ['terca', 'terca-feira', 'ter', 'tuesday', 'tue'],
    ['quarta', 'quarta-feira', 'qua', 'wednesday', 'wed'], ['quinta', 'quinta-feira', 'qui', 'thursday', 'thu'], ['sexta', 'sexta-feira', 'sex', 'friday', 'fri'],
    ['sabado', 'sab', 'saturday', 'sat']];
  const MONTHS = [['janeiro', 'jan', 'january'], ['fevereiro', 'fev', 'february', 'feb'], ['marco', 'mar', 'march'], ['abril', 'abr', 'april', 'apr'], ['maio', 'mai', 'may'], ['junho', 'jun', 'june'],
    ['julho', 'jul', 'july'], ['agosto', 'ago', 'august', 'aug'], ['setembro', 'set', 'september', 'sep'], ['outubro', 'out', 'october', 'oct'], ['novembro', 'nov', 'november'], ['dezembro', 'dez', 'december', 'dec']];
  const wdIndex = w => WD_WORDS.findIndex(list => list.includes(w));
  const monthIndex = w => MONTHS.findIndex(list => list.includes(w));

  /** Finds a date expression; returns {key, from, to} (char span in the folded text) or null. */
  function findDate(f, todayKey) {
    const [ty] = parseKey(todayKey);
    let m;
    if ((m = /\b(depois de amanha|day after tomorrow)\b/.exec(f))) return { key: addDays(todayKey, 2), m };
    if ((m = /\b(hoje|today)\b/.exec(f))) return { key: todayKey, m };
    if ((m = /\b(amanha|tomorrow)\b/.exec(f))) return { key: addDays(todayKey, 1), m };
    if ((m = /\b(ontem|yesterday)\b/.exec(f))) return { key: addDays(todayKey, -1), m };
    if ((m = /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(f))) return { key: `${m[1]}-${m[2]}-${m[3]}`, m };
    if ((m = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/.exec(f))) {
      const d = +m[1]; const mo = +m[2] - 1;
      if (mo < 0 || mo > 11 || d < 1 || d > 31) return null;
      let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : ty;
      let k = keyFromParts(y, mo, Math.min(d, daysInMonth(y, mo)));
      if (!m[3] && k < todayKey) { y++; k = keyFromParts(y, mo, Math.min(d, daysInMonth(y, mo))); }
      return { key: k, m };
    }
    if ((m = /\b(?:(proxima|proximo|next|nesta|neste|this)\s+)?([a-z]+(?:-feira)?)\b/g)) {
      let x;
      const re = /\b(?:(proxima|proximo|next|nesta|neste|this)\s+)?([a-z]+(?:-feira)?)\b/g;
      while ((x = re.exec(f))) {
        const w = wdIndex(x[2]);
        if (w < 0) continue;
        if (x[2].length <= 3 && !x[1] && ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'set', 'mar'].includes(x[2]) && /\b(com|with)\s+$/.test(f.slice(0, x.index))) continue;
        let n = (w - weekday(todayKey) + 7) % 7;
        if (x[1] && /prox|next/.test(x[1]) && n === 0) n = 7;
        return { key: addDays(todayKey, n), m: x };
      }
    }
    if ((m = /\b(?:dia\s+)(\d{1,2})\b/.exec(f))) {
      const [y, mo] = parseKey(todayKey);
      let k = keyFromParts(y, mo, Math.min(+m[1], daysInMonth(y, mo)));
      if (k < todayKey) k = addMonths(k, 1);
      return { key: k, m };
    }
    return null;
  }

  /** Time expressions: "12h", "12h30", "12:30", "às 9", "3pm", "meio-dia", ranges "14h às 15h30". */
  function findTime(f) {
    const T = String.raw`(\d{1,2})(?:(?::|h)(\d{2}))?\s*(h|am|pm)?`;
    const range = new RegExp(String.raw`\b(?:das?|from|de)?\s*${T}\s*(?:as|às|ate|to|-|–)\s*${T}`).exec(f);
    const conv = (h, mi, suf) => { h = +h; mi = +(mi || 0); if (suf === 'pm' && h < 12) h += 12; if (suf === 'am' && h === 12) h = 0; return h * 60 + mi; };
    if (range && (range[3] || range[2] || range[6] || range[5]) && +range[1] < 25 && +range[4] < 25) {
      const suf2 = range[6]; const suf1 = range[3] || (suf2 === 'pm' || suf2 === 'am' ? suf2 : undefined);
      return { start: conv(range[1], range[2], suf1), end: conv(range[4], range[5], suf2), m: range };
    }
    let m = /\b(meio-dia|meio dia|noon)\b/.exec(f);
    if (m) return { start: 12 * 60, m };
    m = /\b(?:as|às|at)?\s*(\d{1,2})(?::(\d{2})|h(\d{2})?|\s*(am|pm))\b/.exec(f);
    if (m && +m[1] < 24) {
      const mi = m[2] || m[3];
      return { start: conv(m[1], mi, m[4]), m };
    }
    return null;
  }
  function findDuration(f) {
    const m = /\b(?:por|for|durante)\s+(\d+(?:[.,]\d+)?)\s*(h|hr|hrs|hora|horas|hour|hours|m|min|mins|minuto|minutos|minute|minutes)\b(?:\s*(?:e\s*)?(\d+)\s*(?:m|min|minutos|minutes))?/.exec(f);
    if (!m) return null;
    const n = parseFloat(m[1].replace(',', '.'));
    const mins = /^h/.test(m[2]) ? n * 60 + (+m[3] || 0) : n;
    return { minutes: Math.round(mins), m };
  }

  /**
   * "almoço com Ana terça 12h" → {title, startMs, endMs, allDay, startKey, location}.
   * Without a time the result is all-day; without a date it is today (or tomorrow when that time has
   * already passed). Defaults to one hour.
   */
  function parseQuick(text, nowMs, tz, o = {}) {
    const src = String(text || '').trim();
    if (!src) return null;
    let location;
    let body = src.replace(/\s@\s*([^@]+)$/, (_, loc) => { location = loc.trim(); return ''; });
    const f = fold(body);
    const cut = [];
    const todayKey = keyOf(nowMs, tz);
    const date = findDate(f, todayKey);
    if (date) cut.push([date.m.index, date.m.index + date.m[0].length]);
    const fRest = blank(f, cut);
    const time = findTime(fRest);
    if (time) cut.push([time.m.index, time.m.index + time.m[0].length]);
    const dur = findDuration(blank(f, cut));
    if (dur) cut.push([dur.m.index, dur.m.index + dur.m[0].length]);
    const title = tidyTitle(blankOriginal(body, cut)) || o.untitled || '(sem título)';
    let key = date ? date.key : todayKey;
    if (!time) {
      return { title: title.replace(/\b(dia inteiro|all day)\b/i, '').trim() || title, allDay: true, startKey: key, endKey: addDays(key, 1), location, hasDate: !!date, hasTime: false };
    }
    const [y, m, d] = parseKey(key);
    let startMs = fromZoned(y, m, d, Math.floor(time.start / 60), time.start % 60, tz);
    if (!date && startMs < nowMs) { key = addDays(key, 1); const p = parseKey(key); startMs = fromZoned(p[0], p[1], p[2], Math.floor(time.start / 60), time.start % 60, tz); }
    let endMs = startMs + (dur ? dur.minutes : o.defaultMinutes || 60) * MIN;
    if (time.end != null) { const p = parseKey(key); endMs = fromZoned(p[0], p[1], p[2], Math.floor(time.end / 60), time.end % 60, tz); if (endMs <= startMs) endMs += DAY; }
    return { title, allDay: false, startMs, endMs, startKey: key, location, hasDate: !!date, hasTime: true };
  }
  const blank = (s, cuts) => { let out = s; for (const [a, b] of cuts) out = out.slice(0, a) + ' '.repeat(b - a) + out.slice(b); return out; };
  const blankOriginal = (s, cuts) => { const f = fold(s); return f.length === s.length ? blank(s, cuts) : s; };
  const STOP = /^(?:as|às|de|das|do|da|em|no|na|para|pra|at|on|the|for|e|,|-)$/i;
  function tidyTitle(s) {
    const w = s.replace(/\s+/g, ' ').trim().split(' ');
    while (w.length && STOP.test(w[w.length - 1])) w.pop();
    while (w.length && STOP.test(w[0])) w.shift();
    return w.join(' ');
  }

  /** "15/03", "próxima sexta", "março 2027", ISO → day key, or null. */
  function parseGoTo(text, todayKey) {
    const f = fold(text).trim();
    if (!f) return null;
    let m = /^([a-z]+)(?:\s+(?:de\s+)?(\d{4}))?$/.exec(f);
    if (m && monthIndex(m[1]) >= 0 && wdIndex(m[1]) < 0) {
      const [ty, tm] = parseKey(todayKey);
      const mo = monthIndex(m[1]);
      const y = m[2] ? +m[2] : (mo < tm ? ty + 1 : ty);
      return keyFromParts(y, mo, 1);
    }
    if ((m = /^(\d{4})$/.exec(f))) return `${m[1]}-01-01`;
    const d = findDate(f, todayKey);
    return d ? d.key : null;
  }

  /* ── free time ──────────────────────────────────────────────────────────── */
  /**
   * First start ≥ `fromMs`, on a 15-minute grid, inside working hours, that fits `minutes` without
   * touching a busy interval. `busy` needs startMs/endMs only. Searches `horizon` days.
   */
  function nextFreeSlot(busy, fromMs, minutes, o = {}) {
    const tz = o.tz; const startH = o.start ?? 9; const endH = o.end ?? 18;
    const days = o.days || [1, 2, 3, 4, 5]; const step = 15 * MIN; const need = minutes * MIN;
    const sorted = busy.filter(b => b.endMs > fromMs && !b.allDay && b.transparency !== 'free').sort((a, b) => a.startMs - b.startMs);
    let k = keyOf(fromMs, tz);
    for (let i = 0; i < (o.horizon || 30); i++, k = addDays(k, 1)) {
      if (!days.includes(weekday(k))) continue;
      const [y, m, d] = parseKey(k);
      const open = fromZoned(y, m, d, startH, 0, tz); const close = fromZoned(y, m, d, endH, 0, tz);
      let t = Math.max(open, Math.ceil(fromMs / step) * step);
      while (t + need <= close) {
        const clash = sorted.find(b => b.startMs < t + need && b.endMs > t);
        if (!clash) return t;
        t = Math.ceil(clash.endMs / step) * step;
      }
    }
    return null;
  }

  /* ── holidays (Brazil) ──────────────────────────────────────────────────── */
  function easter(y) { // Anonymous Gregorian algorithm
    const a = y % 19; const b = Math.floor(y / 100); const c = y % 100; const d = Math.floor(b / 4); const e = b % 4;
    const f = Math.floor((b + 8) / 25); const g = Math.floor((b - f + 1) / 3); const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4); const k = c % 4; const l = (32 + 2 * e + 2 * i - h - k) % 7; const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31) - 1; const day = ((h + l - 7 * m + 114) % 31) + 1;
    return keyFromParts(y, month, day);
  }
  function holidaysBR(y) {
    const map = new Map();
    const add = (k, name, type = 'national') => map.set(k, { name, type });
    const md = (m, d) => keyFromParts(y, m - 1, d);
    add(md(1, 1), 'Confraternização Universal'); add(md(4, 21), 'Tiradentes'); add(md(5, 1), 'Dia do Trabalho');
    add(md(9, 7), 'Independência do Brasil'); add(md(10, 12), 'Nossa Senhora Aparecida'); add(md(11, 2), 'Finados');
    add(md(11, 15), 'Proclamação da República'); if (y >= 2024) add(md(11, 20), 'Dia da Consciência Negra'); add(md(12, 25), 'Natal');
    const e = easter(y);
    add(addDays(e, -48), 'Carnaval', 'optional'); add(addDays(e, -47), 'Carnaval', 'optional'); add(addDays(e, -46), 'Quarta-feira de Cinzas', 'optional');
    add(addDays(e, -2), 'Sexta-feira Santa'); add(e, 'Páscoa', 'observance'); add(addDays(e, 60), 'Corpus Christi', 'optional');
    return map;
  }

  /* ── search ─────────────────────────────────────────────────────────────── */
  const STATUS_WORDS = { confirmed: ['confirmado', 'confirmed'], tentative: ['tentativo', 'talvez', 'tentative', 'maybe'], cancelled: ['cancelado', 'cancelled', 'canceled'] };
  /** Query syntax: free words (all must match) plus `com:` `local:` `cal:` `status:` (and `with:` `at:`). */
  function matchQuery(ev, q, calendars) {
    const terms = fold(q).trim().split(/\s+/).filter(Boolean);
    if (!terms.length) return true;
    const hay = fold([ev.title, ev.description, ev.location].join(' '));
    for (const t of terms) {
      const m = /^(com|with|local|at|cal|status):(.*)$/.exec(t);
      if (!m) { if (!hay.includes(t)) return false; continue; }
      const v = m[2];
      if (!v) continue;
      if (m[1] === 'com' || m[1] === 'with') { if (!(ev.attendees || []).some(a => fold(`${a.name || ''} ${a.email || ''}`).includes(v))) return false; }
      else if (m[1] === 'local' || m[1] === 'at') { if (!fold(ev.location).includes(v)) return false; }
      else if (m[1] === 'cal') { const c = calendars && calendars[ev.calendarId]; if (!fold((c && c.name) || ev.calendarId).includes(v)) return false; }
      else if (m[1] === 'status') { const st = ev.status || 'confirmed'; if (!(st.startsWith(v) || (STATUS_WORDS[st] || []).some(w => w.startsWith(v)))) return false; }
    }
    return true;
  }

  /* ── ICS ────────────────────────────────────────────────────────────────── */
  const icsEsc = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  const icsUnesc = s => s.replace(/\\n/gi, '\n').replace(/\\([;,\\])/g, '$1');
  const icsUTC = ms => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const icsDate = k => k.replace(/-/g, '');
  function fold75(line) {
    const out = []; let cur = ''; let bytes = 0;
    for (const ch of line) {
      const b = new TextEncoder().encode(ch).length;
      if (bytes + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; bytes = 0; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n ');
  }
  function toICS(events, tz, o = {}) {
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${o.prodId || 'Material Design'}//Calendar//PT-BR`, 'CALSCALE:GREGORIAN'];
    const stamp = icsUTC(o.now || Date.now());
    for (const raw of events) {
      const ev = raw.startMs != null ? raw : normalize(raw, tz);
      L.push('BEGIN:VEVENT', `UID:${ev.uid || ev.recurringId || ev.id}`, `DTSTAMP:${stamp}`);
      if (ev.allDay) L.push(`DTSTART;VALUE=DATE:${icsDate(ev.startKey)}`, `DTEND;VALUE=DATE:${icsDate(ev.endKey)}`);
      else L.push(`DTSTART:${icsUTC(ev.startMs)}`, `DTEND:${icsUTC(ev.endMs)}`);
      L.push(`SUMMARY:${icsEsc(ev.title || '')}`);
      if (ev.location) L.push(`LOCATION:${icsEsc(ev.location)}`);
      if (ev.description) L.push(`DESCRIPTION:${icsEsc(ev.description)}`);
      if (ev.rrule && !ev.recurringId) L.push(`RRULE:${typeof ev.rrule === 'string' ? ev.rrule.replace(/^RRULE:/i, '') : ''}`);
      if (ev.status) L.push(`STATUS:${String(ev.status).toUpperCase()}`);
      L.push('END:VEVENT');
    }
    L.push('END:VCALENDAR');
    return L.map(fold75).join('\r\n') + '\r\n';
  }
  function parseICS(text, tz) {
    const lines = String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/);
    const out = []; let cur = null;
    const val = (params, v) => {
      if (/VALUE=DATE(?!-)/.test(params) || /^\d{8}$/.test(v)) return { key: `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}` };
      const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(v);
      if (!m) return { ms: Date.parse(v) };
      if (m[7]) return { ms: Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) };
      const tzm = /TZID=([^;:]+)/.exec(params);
      let zone = tzm ? tzm[1].replace(/^"|"$/g, '') : tz;
      try { new Intl.DateTimeFormat('en', { timeZone: zone }); } catch (e) { zone = tz; }
      return { ms: fromZoned(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], zone) };
    };
    for (const line of lines) {
      if (/^BEGIN:VEVENT/i.test(line)) { cur = { exdates: [] }; continue; }
      if (/^END:VEVENT/i.test(line)) {
        if (cur && (cur.start != null)) { if (!cur.exdates.length) delete cur.exdates; out.push(cur); }
        cur = null; continue;
      }
      if (!cur) continue;
      const i = line.indexOf(':'); if (i < 0) continue;
      const head = line.slice(0, i); const v = line.slice(i + 1);
      const [name, ...ps] = head.split(';'); const params = ps.join(';');
      switch (name.toUpperCase()) {
        case 'UID': cur.id = v; break;
        case 'SUMMARY': cur.title = icsUnesc(v); break;
        case 'LOCATION': cur.location = icsUnesc(v); break;
        case 'DESCRIPTION': cur.description = icsUnesc(v); break;
        case 'RRULE': cur.rrule = v; break;
        case 'STATUS': cur.status = v.toLowerCase(); break;
        case 'DTSTART': case 'DTEND': {
          const r = val(params, v);
          const k = name.toUpperCase() === 'DTSTART' ? 'start' : 'end';
          if (r.key) { cur[k] = r.key; cur.allDay = true; } else cur[k] = new Date(r.ms).toISOString();
          break;
        }
        case 'EXDATE': for (const x of v.split(',')) { const r = val(params, x); cur.exdates.push(r.key || new Date(r.ms).toISOString()); } break;
        default:
      }
    }
    return out;
  }

  /* ── edits ──────────────────────────────────────────────────────────────── */
  /**
   * Apply put/delete ops to a raw event list. Returns the next list and the ops that undo it, so an
   * undo stack is a list of inverses and a controlled parent receives the same ops a server would.
   */
  function applyOps(events, ops) {
    const byId = new Map(events.map((e, i) => [String(e.id), i]));
    const next = events.slice();
    const inverse = [];
    const dead = new Set();
    for (const o of ops) {
      if (o.op === 'put') {
        const id = String(o.event.id);
        if (byId.has(id) && !dead.has(id)) { const i = byId.get(id); inverse.unshift({ op: 'put', event: next[i] }); next[i] = o.event; }
        else { inverse.unshift({ op: 'del', id }); byId.set(id, next.length); next.push(o.event); dead.delete(id); }
      } else if (o.op === 'del') {
        const id = String(o.id);
        if (byId.has(id) && !dead.has(id)) { inverse.unshift({ op: 'put', event: next[byId.get(id)] }); dead.add(id); }
      }
    }
    return { next: next.filter(e => !dead.has(String(e.id))), inverse };
  }
  const RAW_SKIP = new Set(['key', 'startMs', 'endMs', 'startKey', 'endKey', 'recurringId', 'originalStart']);
  /** The raw event (as the caller supplied it) without the fields `normalize`/`expand` add. */
  function rawOf(occ) { const r = {}; for (const k in occ) if (!RAW_SKIP.has(k)) r[k] = occ[k]; return r; }
  const isoOf = ms => new Date(ms).toISOString();
  const findRaw = (events, id) => events.find(e => String(e.id) === String(id));
  function untilBefore(rrule, key) {
    const parts = String(rrule).replace(/^RRULE:/i, '').split(';').filter(p => !/^(UNTIL|COUNT)=/i.test(p));
    parts.push('UNTIL=' + addDays(key, -1).replace(/-/g, ''));
    return parts.join(';');
  }
  /**
   * Edit an occurrence. `patch` holds raw fields (start/end as ISO strings or day keys, title, …).
   * scope: 'this' (an override), 'following' (split the series), 'all' (shift the master by the same
   * delta, so moving Tuesday's instance an hour later moves every instance an hour later).
   */
  function editOccurrence(events, occ, patch, scope = 'this', tz) {
    const masterId = occ.recurringId ?? (occ.recurringEventId != null && scope !== 'this' ? occ.recurringEventId : null);
    if (masterId == null) {
      const raw = findRaw(events, occ.id) || rawOf(occ);
      return [{ op: 'put', event: { ...raw, ...patch } }];
    }
    const master = findRaw(events, masterId);
    if (!master) return [{ op: 'put', event: { ...rawOf(occ), ...patch } }];
    const M = normalize(master, tz);
    const occKey = occ.recurringEventId != null ? (isKey(occ.originalStart) ? occ.originalStart : keyOf(toMs(occ.originalStart), tz)) : occ.startKey;
    if (scope === 'this') {
      const id = occ.recurringEventId != null ? occ.id : `${master.id}_${occKey.replace(/-/g, '')}`;
      const base = occ.recurringEventId != null ? (findRaw(events, occ.id) || rawOf(occ)) : { ...rawOf(occ), rrule: undefined, exdates: undefined };
      const ev = { ...base, ...patch, id, recurringEventId: master.id, originalStart: occ.recurringEventId != null ? occ.originalStart : (M.allDay ? occKey : isoOf(occ.startMs)) };
      delete ev.rrule; delete ev.exdates;
      return [{ op: 'put', event: ev }];
    }
    const newStart = patch.start != null ? (isKey(patch.start) ? dayStart(patch.start, tz) : toMs(patch.start)) : occ.startMs;
    const newEnd = patch.end != null ? (isKey(patch.end) ? dayStart(patch.end, tz) : toMs(patch.end)) : occ.endMs;
    const rest = { ...patch }; delete rest.start; delete rest.end;
    if (scope === 'all' || occKey <= M.startKey) {
      const delta = newStart - occ.startMs;
      const dur = newEnd - newStart;
      const ms = M.startMs + delta;
      const ev = { ...master, ...rest };
      if (M.allDay) { const sk = keyOf(ms, tz); ev.start = sk; ev.end = addDays(sk, Math.max(1, Math.round(dur / DAY))); }
      else { ev.start = isoOf(ms); ev.end = isoOf(ms + dur); }
      return [{ op: 'put', event: ev }];
    }
    const head = { ...master, rrule: untilBefore(master.rrule, occKey) };
    const tailRule = String(master.rrule).replace(/^RRULE:/i, '').split(';').filter(p => !/^COUNT=/i.test(p)).join(';');
    const tail = { ...master, ...rest, id: `${master.id}_${occKey.replace(/-/g, '')}f`, rrule: tailRule, exdates: undefined };
    if (M.allDay) { tail.start = keyOf(newStart, tz); tail.end = addDays(tail.start, Math.max(1, Math.round((newEnd - newStart) / DAY))); }
    else { tail.start = isoOf(newStart); tail.end = isoOf(newEnd); }
    delete tail.exdates;
    return [{ op: 'put', event: head }, { op: 'put', event: tail }];
  }
  /** Delete an occurrence: 'this' (EXDATE), 'following' (UNTIL), 'all' (master and its overrides). */
  function deleteOccurrence(events, occ, scope = 'this') {
    const masterId = occ.recurringId ?? occ.recurringEventId;
    if (masterId == null) return [{ op: 'del', id: occ.id }];
    const master = findRaw(events, masterId);
    const ops = [];
    if (occ.recurringEventId != null) ops.push({ op: 'del', id: occ.id });
    if (!master) return ops;
    const occKey = occ.recurringEventId != null ? (isKey(occ.originalStart) ? occ.originalStart : null) || occ.startKey : occ.startKey;
    const masterKey = isKey(master.start) ? master.start : null;
    if (scope === 'all' || (scope === 'following' && masterKey && occKey <= masterKey)) {
      ops.push({ op: 'del', id: master.id });
      for (const e of events) if (String(e.recurringEventId) === String(master.id) && String(e.id) !== String(occ.id)) ops.push({ op: 'del', id: e.id });
      return ops;
    }
    if (scope === 'following') return [...ops, { op: 'put', event: { ...master, rrule: untilBefore(master.rrule, occKey) } }];
    const orig = occ.recurringEventId != null ? occ.originalStart : (occ.allDay ? occ.startKey : isoOf(occ.startMs));
    return [...ops, { op: 'put', event: { ...master, exdates: [...(master.exdates || []), orig] } }];
  }

  /* ── colour ─────────────────────────────────────────────────────────────── */
  const hexRgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  const lin = c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lum = h => { const [r, g, b] = hexRgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  function contrast(a, b) { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  const rgbHex = rgb => '#' + rgb.map(c => Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const A = hexRgb(a); const B = hexRgb(b); return rgbHex(A.map((v, i) => v + (B[i] - v) * t)); };
  const colorCache = new Map();
  /**
   * Container, on-container and accent for a calendar colour. With the system's HCT engine loaded
   * (`globalThis.MDHct`, from tokens/_hct.js) these are the M3 tones 90/10/40 (light) and 30/90/80
   * (dark) of the colour's own palette — the same arithmetic as every shipped scheme. Without it, a
   * tint/shade mix whose text is checked against 4.5:1.
   */
  function eventColors(hex, mode = 'light') {
    const id = hex + mode;
    const hit = colorCache.get(id);
    if (hit) return hit;
    let r;
    const H = typeof globalThis !== 'undefined' && globalThis.MDHct;
    if (H && /^#[0-9a-f]{6}$/i.test(hex)) {
      const p = H.corePalette(hex);
      const t = n => H.hct(p.primary[0], p.primary[1], n);
      r = mode === 'dark' ? { bg: t(30), fg: t(90), accent: t(80) } : { bg: t(90), fg: t(10), accent: t(40) };
    } else {
      const bg = mode === 'dark' ? mix(hex, '#141218', 0.62) : mix(hex, '#ffffff', 0.8);
      const fgLight = mode === 'dark' ? mix(hex, '#ffffff', 0.85) : mix(hex, '#000000', 0.75);
      const fg = contrast(bg, fgLight) >= 4.5 ? fgLight : (contrast(bg, '#000000') > contrast(bg, '#ffffff') ? '#000000' : '#ffffff');
      r = { bg, fg, accent: mode === 'dark' ? mix(hex, '#ffffff', 0.3) : hex };
    }
    if (contrast(r.bg, r.fg) < 4.5) r.fg = contrast(r.bg, '#000000') > contrast(r.bg, '#ffffff') ? '#000000' : '#ffffff';
    colorCache.set(id, r);
    return r;
  }

  /* ── list virtualisation ────────────────────────────────────────────────── */
  /** Flat rows with fixed heights per kind, plus cumulative offsets for binary search. */
  function listRows(groups, h = { header: 40, row: 56 }) {
    const rows = [];
    let y = 0;
    for (const g of groups) {
      rows.push({ type: 'header', dayKey: g.key, top: y, height: h.header, count: g.items.length });
      y += h.header;
      for (const it of g.items) { rows.push({ type: 'event', dayKey: g.key, item: it, top: y, height: h.row }); y += h.row; }
    }
    rows.total = y;
    return rows;
  }
  function visibleRange(rows, scrollTop, viewport, overscan = 4) {
    let lo = 0; let hi = rows.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (rows[mid].top + rows[mid].height <= scrollTop) lo = mid + 1; else hi = mid; }
    let end = lo;
    while (end < rows.length && rows[end].top < scrollTop + viewport) end++;
    return [Math.max(0, lo - overscan), Math.min(rows.length, end + overscan)];
  }

  return {
    MIN, HOUR, DAY, pad, keyFromParts, parseKey, addDays, addMonths, diffDays, weekday, startOfWeek, daysInMonth, isoWeek, isKey,
    tzOffset, zoned, fromZoned, keyOf, dayStart, minutesIntoDay, viewDays, shiftDate, toMs, normalize,
    parseRRule, expand, describeRRule, buildIndex, prepare, rangeIndex, queryKeys, countByDay, byStart, layoutDay, layoutBars,
    fold, parseQuick, parseGoTo, nextFreeSlot, holidaysBR, easter, matchQuery, toICS, parseICS,
    contrast, mix, eventColors, listRows, visibleRange, applyOps, editOccurrence, deleteOccurrence, rawOf,
  };
})();
export const {
  MIN, HOUR, DAY, pad, keyFromParts, parseKey, addDays, addMonths, diffDays, weekday, startOfWeek, daysInMonth, isoWeek, isKey,
  tzOffset, zoned, fromZoned, keyOf, dayStart, minutesIntoDay, viewDays, shiftDate, toMs, normalize,
  parseRRule, expand, describeRRule, buildIndex, prepare, rangeIndex, queryKeys, countByDay, byStart, layoutDay, layoutBars,
  fold, parseQuick, parseGoTo, nextFreeSlot, holidaysBR, easter, matchQuery, toICS, parseICS,
  contrast, mix, eventColors, listRows, visibleRange, applyOps, editOccurrence, deleteOccurrence, rawOf,
} = CalendarCore;
export default CalendarCore;
