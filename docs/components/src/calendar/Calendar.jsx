/**
 * Calendar — day, week, N-day, month, year, list and resource-timeline views over one event model.
 *
 * DOM component (not the RN shim): drag, virtualised scrolling, a keyboard grid and sticky headers need
 * real elements. Colour still comes from `useTheme()`, as role variables on the root, so every theme,
 * mode and contrast level the ThemeProvider resolves reaches the calendar exactly as it reaches Button.
 *
 * Data flows one way. Every change is a list of put/delete ops (`CalendarCore.applyOps`); the
 * component keeps its own copy when uncontrolled (`defaultEvents`), and always reports the ops and the
 * resulting list (`onEventsChange`) plus per-event callbacks for a server. A callback that returns a
 * rejected promise rolls the change back — optimistic UI with rollback.
 */
const { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } = React;
const CC = CalendarCore;
const ROLES = ['primary', 'secondary', 'tertiary', 'error'];
const PALETTE = ['#0b57d0', '#188038', '#e8710a', '#9334e6', '#d93025', '#00897b', '#b06000', '#3f51b5'];
const ELEV = ['none', '0px 1px 2px 0px rgba(0,0,0,.3),0px 1px 3px 1px rgba(0,0,0,.15)', '0px 1px 2px 0px rgba(0,0,0,.3),0px 2px 6px 2px rgba(0,0,0,.15)', '0px 1px 3px 0px rgba(0,0,0,.3),0px 4px 8px 3px rgba(0,0,0,.15)', '0px 2px 3px 0px rgba(0,0,0,.3),0px 6px 10px 4px rgba(0,0,0,.15)'];
const TIMED_VIEWS = ['day', 'days', 'week', 'workweek'];

function injectCalCss() {
  if (typeof document === 'undefined' || document.querySelector('style[data-mdcal]')) return;
  const s = document.createElement('style');
  s.setAttribute('data-mdcal', '');
  s.textContent = CAL_CSS;
  document.head.appendChild(s);
}
const Ic = ({ n, fill, label, style }) => <span className={'ms' + (fill ? ' fill' : '')} aria-hidden={label ? undefined : 'true'} role={label ? 'img' : undefined} aria-label={label} style={style}>{n}</span>;
let idSeq = 0;
const newId = () => 'ev-' + Date.now().toString(36) + '-' + (++idSeq).toString(36);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isTyping = el => el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } };
const fallbackTheme = () => ({ colors: {}, shape: { extraSmall: 4, small: 8, medium: 12, large: 16, extraLarge: 28 }, typescale: {}, mode: 'light' });

/* ── formatting ─────────────────────────────────────────────────────────── */
function useFormat(locale, tz, hour12) {
  return useMemo(() => {
    const D = o => new Intl.DateTimeFormat(locale, { timeZone: 'UTC', ...o });
    const T = o => new Intl.DateTimeFormat(locale, { timeZone: tz, ...o });
    const h12 = hour12 ?? /h1[12]/.test(new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle || '');
    const time = T({ hour: 'numeric', minute: '2-digit', hour12: h12 });
    const at = k => new Date(CC.dayStart(k, 'UTC') + 12 * 3600000);
    const f = {
      wd: D({ weekday: 'short' }), wdLong: D({ weekday: 'long' }), dnum: D({ day: 'numeric' }), monthYear: D({ month: 'long', year: 'numeric' }),
      month: D({ month: 'long' }), monthShort: D({ month: 'short' }), full: D({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
      med: D({ weekday: 'short', day: 'numeric', month: 'short' }), short: D({ day: 'numeric', month: 'short' }), range: D({ day: 'numeric', month: 'short', year: 'numeric' }),
    };
    const cap = s => (s ? s.charAt(0).toLocaleUpperCase(locale) + s.slice(1) : s);
    const hourFmt = new Intl.DateTimeFormat(locale, { timeZone: 'UTC', hour: 'numeric', ...(h12 ? {} : { minute: '2-digit' }), hour12: h12 });
    return {
      h12,
      time: ms => time.format(ms),
      hour: h => hourFmt.format(Date.UTC(2000, 0, 1, h)),
      wd: k => f.wd.format(at(k)).replace('.', ''),
      wdLong: k => f.wdLong.format(at(k)),
      dnum: k => f.dnum.format(at(k)),
      monthYear: k => cap(f.monthYear.format(at(k))),
      month: k => cap(f.month.format(at(k))),
      monthShort: k => f.monthShort.format(at(k)).replace('.', ''),
      full: k => cap(f.full.format(at(k))),
      med: k => cap(f.med.format(at(k))),
      short: k => f.short.format(at(k)),
      range: (a, b) => (a === b ? f.range.format(at(a)) : f.range.formatRange ? f.range.formatRange(at(a), at(b)) : `${f.range.format(at(a))} – ${f.range.format(at(b))}`),
      cap,
      wdNames: ws => Array.from({ length: 7 }, (_, i) => f.wd.format(new Date(Date.UTC(2023, 0, 1 + ((i + ws) % 7), 12))).replace('.', '')),
    };
  }, [locale, tz, hour12]);
}
function durationText(ms, locale) {
  const m = Math.round(ms / 60000);
  const pt = /^pt/.test(locale);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60); const r = m % 60;
  return r ? `${h} h ${r} min` : (pt ? `${h} h` : `${h} h`);
}
/* When an event happens, as the time first and the date second; a timed event across days carries its
   dates in the time. Same as the native Calendar's `whenParts`. */
function whenParts(o, fmt, S) {
  const last = CC.addDays(o.endKey, -1);
  if (o.allDay) return { time: S.allDay, date: o.startKey === last ? fmt.full(o.startKey) : fmt.range(o.startKey, last) };
  return o.startKey === last
    ? { time: `${fmt.time(o.startMs)} – ${fmt.time(o.endMs)}`, date: fmt.full(o.startKey) }
    : { time: `${fmt.med(o.startKey)} ${fmt.time(o.startMs)} – ${fmt.med(last)} ${fmt.time(o.endMs)}`, date: '' };
}
/* The details sheet's and quick-create preview's "when" line: date first, then time. */
function whenText(o, fmt, S, locale) {
  const { time, date } = whenParts(o, fmt, S);
  return date ? `${date} · ${time}` : time;
}
/* `eventName` from src/calendar/calendar-copy.js, copied because this file is plain globals: the visible
   text first, in display order (WCAG 2.5.3 Label in Name), then the rest of `parts`. A test keeps the two
   identical. */
function eventName(shown, parts, time) {
  const rest = parts.filter(Boolean);
  const out = [];
  shown.filter(Boolean).forEach((s, i, all) => {
    const last = i === all.length - 1;
    const at = rest.findIndex((p) => p === s || (last && Boolean(time) && p === time && p.startsWith(s)));
    out.push(at < 0 ? s : rest.splice(at, 1)[0]);
  });
  return [...out, ...rest].join(', ');
}
const titleOf = (o, S) => (o.busyOnly ? S.busy : (o.title || S.untitled));
/* An event's name: title, time, date, place, calendar, status as a word. `shown` is the text the view
   draws on the event, in its order, and the name starts with it. Same as the native `spokenFor`. */
function ariaFor(o, fmt, S, calName, locale, shown = []) {
  const { time, date } = whenParts(o, fmt, S);
  const parts = [titleOf(o, S), time, date];
  if (o.location && !o.busyOnly) parts.push(o.location);
  if (calName) parts.push(calName);
  if (o.status === 'tentative') parts.push(S.tentative);
  if (o.status === 'cancelled') parts.push(S.cancelled);
  if (o.recurringId != null || o.rrule) parts.push(S.recurring);
  if (o.editable === false) parts.push(S.readOnly);
  return eventName(shown, parts, time);
}
function highlight(text, q) {
  const words = CC.fold(q).split(/\s+/).filter(w => w && !w.includes(':'));
  if (!words.length || !text) return text;
  const f = CC.fold(text);
  const marks = [];
  for (const w of words) { let i = f.indexOf(w); while (i >= 0) { marks.push([i, i + w.length]); i = f.indexOf(w, i + 1); } }
  if (!marks.length || f.length !== text.length) return text;
  marks.sort((a, b) => a[0] - b[0]);
  const out = []; let at = 0;
  marks.forEach(([a, b], n) => { if (a < at) return; out.push(text.slice(at, a), <mark key={n}>{text.slice(a, b)}</mark>); at = b; });
  out.push(text.slice(at));
  return out;
}

/* ── the component ──────────────────────────────────────────────────────── */
function Calendar(props) {
  const {
    events: eventsProp, defaultEvents, onEventsChange, onEventCreate, onEventChange, onEventDelete, onEventClick, onBeforeEventChange, loadEvents,
    calendars: calendarsProp, resources = [], view: viewProp, defaultView = 'week', onViewChange, date: dateProp, defaultDate, onDateChange, onRangeChange,
    locale = 'en', timeZone, secondaryTimeZone, weekStart, days: nDays = 3, hideWeekends: hideWeekendsProp = false, showWeekNumbers = true,
    businessHours = { days: [1, 2, 3, 4, 5], start: 9, end: 18 }, slotMinutes = 15, defaultDuration = 60, hourHeight: hourHeightProp = 48, scrollToHour = 8,
    holidays, readOnly = false, sidebar: sidebarProp = true, fab = true, height = 720, density: densityProp = 'comfortable', hour12, strings, renderEvent,
    persistKey, syncUrl = false, now: nowProp, reducedMotion, style, className, autoFocus,
  } = props;
  injectCalCss();
  const theme = (typeof __ds_scope !== 'undefined' && __ds_scope.useTheme) ? __ds_scope.useTheme() : fallbackTheme();
  const tz = timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const S = useMemo(() => ({ ...(/^pt/i.test(locale) ? CAL_STRINGS['pt-BR'] : CAL_STRINGS.en), ...(strings || {}) }), [locale, strings]);
  const ws = useMemo(() => {
    if (weekStart != null) return weekStart;
    try { const fd = new Intl.Locale(locale).weekInfo?.firstDay ?? new Intl.Locale(locale).getWeekInfo?.().firstDay; if (fd) return fd % 7; } catch (e) { /* older engines */ }
    return /^(pt|en-US|en-CA|ja|he)/.test(locale) ? 0 : 1;
  }, [weekStart, locale]);
  const fmt = useFormat(locale, tz, hour12);
  const persisted = useMemo(() => (persistKey ? lsGet('mdcal:' + persistKey) || {} : {}), [persistKey]);

  /* clock */
  const [nowS, setNowS] = useState(() => Date.now());
  useEffect(() => { if (nowProp != null) return undefined; const t = setInterval(() => setNowS(Date.now()), 30000); return () => clearInterval(t); }, [nowProp]);
  const nowMs = nowProp ?? nowS;
  const today = CC.keyOf(nowMs, tz);

  /* size → layout class */
  const rootRef = useRef(null);
  const [width, setWidth] = useState(1200);
  useLayoutEffect(() => {
    const el = rootRef.current; if (!el) return undefined;
    setWidth(el.clientWidth || 1200);
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const size = width < 600 ? 'compact' : width < 1040 ? 'medium' : 'expanded';

  /* view + date, controlled or not */
  const fromHash = () => { if (!syncUrl || typeof location === 'undefined') return null; const m = /cal=([a-z]+)\/(\d{4}-\d{2}-\d{2})/.exec(location.hash); return m ? { view: m[1], date: m[2] } : null; };
  const [viewS, setViewS] = useState(() => fromHash()?.view || persisted.view || defaultView);
  const [dateS, setDateS] = useState(() => fromHash()?.date || defaultDate || today);
  const view = viewProp ?? viewS;
  const date = dateProp ?? dateS;
  const [dir, setDir] = useState('');
  const setView = useCallback(v => { setDir(''); if (viewProp == null) setViewS(v); onViewChange?.(v); }, [viewProp, onViewChange]);
  const setDate = useCallback((k, d = '') => { setDir(d); if (dateProp == null) setDateS(k); onDateChange?.(k); }, [dateProp, onDateChange]);
  const [hideWeekends, setHideWeekends] = useState(persisted.hideWeekends ?? hideWeekendsProp);
  const [weekNums, setWeekNums] = useState(persisted.weekNums ?? showWeekNumbers);
  const [density, setDensity] = useState(persisted.density || densityProp);
  const [hourHeight, setHourHeight] = useState(persisted.hourHeight || hourHeightProp);
  const [showSide, setShowSide] = useState(persisted.sidebar ?? sidebarProp);
  const [hidden, setHidden] = useState(() => new Set(persisted.hidden || []));
  useEffect(() => { if (persistKey) lsSet('mdcal:' + persistKey, { view, hideWeekends, weekNums, density, hourHeight, sidebar: showSide, hidden: [...hidden] }); }, [persistKey, view, hideWeekends, weekNums, density, hourHeight, showSide, hidden]);
  useEffect(() => { if (syncUrl && typeof history !== 'undefined') { try { history.replaceState(null, '', '#cal=' + view + '/' + date); } catch (e) { /* sandboxed */ } } }, [syncUrl, view, date]);

  const effView = size === 'compact' && (view === 'week' || view === 'workweek') ? 'days' : view;
  const viewOpts = { weekStart: ws, days: size === 'compact' ? Math.min(nDays, 3) : nDays, hideWeekends };

  /* events: controlled, uncontrolled, or lazily loaded */
  const controlled = eventsProp != null;
  const [evS, setEvS] = useState(() => defaultEvents || []);
  const rawEvents = controlled ? eventsProp : evS;
  const rawRef = useRef(rawEvents);
  rawRef.current = rawEvents;
  const P = useMemo(() => CC.prepare(rawEvents, tz), [rawEvents, tz]);

  /* calendars */
  const calendars = useMemo(() => {
    if (calendarsProp && calendarsProp.length) return calendarsProp.map((c, i) => ({ ...c, color: c.color || PALETTE[i % PALETTE.length] }));
    const ids = [...new Set(rawEvents.map(e => e.calendarId).filter(x => x != null))];
    return ids.map((id, i) => ({ id, name: String(id), color: PALETTE[i % PALETTE.length] }));
  }, [calendarsProp, rawEvents]);
  const calMap = useMemo(() => Object.fromEntries(calendars.map(c => [c.id, c])), [calendars]);
  const mode = theme.mode === 'dark' ? 'dark' : 'light';
  const colors = theme.colors || {};
  const colorCache = useRef(new Map());
  const colorsFor = useCallback(o => {
    const c = o.color || calMap[o.calendarId]?.color || 'primary';
    const id = c + mode + (colors.surface || '');
    let r = colorCache.current.get(id);
    if (r) return r;
    if (ROLES.includes(c)) {
      const cap = c[0].toUpperCase() + c.slice(1);
      r = { bg: colors[c + 'Container'], fg: colors['on' + cap + 'Container'], accent: colors[c] };
    } else r = CC.eventColors(c, mode);
    try { r = { ...r, past: CC.mix(r.bg, colors.surface || (mode === 'dark' ? '#141218' : '#fef7ff'), 0.45) }; } catch (e) { r = { ...r, past: r.bg }; }
    colorCache.current.set(id, r);
    return r;
  }, [calMap, mode, colors]);
  const evStyle = useCallback(o => { const c = colorsFor(o); return { '--ev-bg': c.bg, '--ev-fg': c.fg, '--ev-accent': c.accent, '--ev-bg-past': c.past }; }, [colorsFor]);

  /* search */
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const visible = useCallback(o => !hidden.has(o.calendarId) && (!query || CC.matchQuery(o, query, calMap)), [hidden, query, calMap]);

  /* the visible window */
  const keys = useMemo(() => {
    if (effView === 'list') return [CC.addDays(date, -365), CC.addDays(date, 365)];
    if (effView === 'timeline') return [date];
    return CC.viewDays(effView, date, viewOpts);
  }, [effView, date, viewOpts.weekStart, viewOpts.days, hideWeekends]); // eslint-disable-line react-hooks/exhaustive-deps
  const firstKey = keys[0]; const lastKey = keys[keys.length - 1];
  const fromMs = CC.dayStart(firstKey, tz); const toMs = CC.dayStart(CC.addDays(lastKey, 1), tz);
  const idx = useMemo(() => CC.rangeIndex(P, fromMs, toMs, tz), [P, fromMs, toMs, tz]);
  useEffect(() => { onRangeChange?.({ view: effView, start: firstKey, end: lastKey, startMs: fromMs, endMs: toMs }); }, [effView, firstKey, lastKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* lazy loading by range, cached, with the neighbouring periods prefetched */
  const [loading, setLoading] = useState(false);
  const loadedRanges = useRef(new Set());
  useEffect(() => {
    if (!loadEvents) return;
    const want = [[firstKey, lastKey], [CC.shiftDate(effView, firstKey, -1, viewOpts), CC.addDays(firstKey, -1)], [CC.addDays(lastKey, 1), CC.shiftDate(effView, lastKey, 1, viewOpts)]];
    want.forEach(([a, b], i) => {
      const id = a + '/' + b;
      if (loadedRanges.current.has(id)) return;
      loadedRanges.current.add(id);
      if (i === 0) setLoading(true);
      Promise.resolve(loadEvents({ start: a, end: b, startMs: CC.dayStart(a, tz), endMs: CC.dayStart(CC.addDays(b, 1), tz) })).then(list => {
        if (!list || !list.length) return;
        const merge = prev => { const ids = new Set(prev.map(e => String(e.id))); const add = list.filter(e => !ids.has(String(e.id))); return add.length ? prev.concat(add) : prev; };
        if (controlled) onEventsChange?.(merge(rawRef.current), { ops: [], label: 'load' }); else setEvS(merge);
      }).catch(() => loadedRanges.current.delete(id)).finally(() => { if (i === 0) setLoading(false); });
    });
  }, [loadEvents, firstKey, lastKey]); // eslint-disable-line react-hooks/exhaustive-deps

  /* holidays */
  const holidayMap = useMemo(() => {
    const kind = holidays === undefined ? (/^pt-BR/i.test(locale) ? 'BR' : null) : holidays;
    if (!kind) return null;
    if (kind instanceof Map) return kind;
    const m = new Map();
    const y0 = +firstKey.slice(0, 4); const y1 = +lastKey.slice(0, 4);
    for (let y = y0; y <= y1; y++) for (const [k, v] of CC.holidaysBR(y)) if (v.type !== 'observance') m.set(k, v);
    return m;
  }, [holidays, locale, firstKey, lastKey]);

  /* live region + snackbar */
  const [said, setSaid] = useState('');
  const announce = useCallback(t => { setSaid(''); requestAnimationFrame(() => setSaid(t)); }, []);
  const [snack, setSnack] = useState(null);
  useEffect(() => { if (!snack) return undefined; const t = setTimeout(() => setSnack(null), snack.ms || 6000); return () => clearTimeout(t); }, [snack]);

  /* selection, surfaces */
  const [selected, setSelected] = useState(() => new Set());
  const [openOcc, setOpenOcc] = useState(null);
  const [editing, setEditing] = useState(null);
  const [quick, setQuick] = useState(null);
  const [scopeAsk, setScopeAsk] = useState(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [goto, setGoto] = useState(null);
  const [morePop, setMorePop] = useState(null);

  /* ── mutations ── */
  const undoStack = useRef([]); const redoStack = useRef([]);
  const apply = useCallback((ops, label, opt = {}) => {
    if (!ops || !ops.length) return;
    const { next, inverse } = CC.applyOps(rawRef.current, ops);
    rawRef.current = next;
    if (!controlled) setEvS(next);
    onEventsChange?.(next, { ops, label });
    const prev = new Map(inverse.filter(o => o.op === 'put').map(o => [String(o.event.id), o.event]));
    const calls = ops.map(o => {
      try {
        if (o.op === 'put') return prev.has(String(o.event.id)) ? onEventChange?.(o.event, { previous: prev.get(String(o.event.id)), label }) : onEventCreate?.(o.event);
        return onEventDelete?.(prev.get(String(o.id)) || { id: o.id });
      } catch (e) { return Promise.reject(e); }
    });
    if (!opt.silent) { undoStack.current.push({ ops, inverse, label }); if (undoStack.current.length > 100) undoStack.current.shift(); redoStack.current = []; }
    setSnack(opt.silent ? { label } : { label, undo: true });
    if (opt.announce) announce(opt.announce);
    Promise.all(calls.map(c => Promise.resolve(c))).catch(() => {
      const back = CC.applyOps(rawRef.current, inverse);
      rawRef.current = back.next;
      if (!controlled) setEvS(back.next);
      onEventsChange?.(back.next, { ops: inverse, label: 'rollback' });
      if (!opt.silent) undoStack.current.pop();
      setSnack({ label: S.reverted, ms: 8000 });
      announce(S.reverted);
    });
  }, [controlled, onEventsChange, onEventChange, onEventCreate, onEventDelete, announce, S]);
  const undo = useCallback(() => { const u = undoStack.current.pop(); if (!u) return; apply(u.inverse, S.undone, { silent: true, announce: S.undone }); redoStack.current.push(u); }, [apply, S]);
  const redo = useCallback(() => { const r = redoStack.current.pop(); if (!r) return; apply(r.ops, S.redone, { silent: true, announce: S.redone }); undoStack.current.push(r); }, [apply, S]);

  const patchTimes = useCallback((o, s, e) => (o.allDay ? { start: CC.keyOf(s, tz), end: CC.keyOf(e, tz) > CC.keyOf(s, tz) ? CC.keyOf(e, tz) : CC.addDays(CC.keyOf(s, tz), 1) } : { start: new Date(s).toISOString(), end: new Date(e).toISOString() }), [tz]);
  const canEdit = o => !readOnly && o && o.editable !== false && !o.busyOnly;
  const commitEdit = useCallback(async (o, patch, scope, label, said_) => {
    if (onBeforeEventChange) {
      let ok = true;
      try { ok = await onBeforeEventChange({ event: o, patch, scope }); } catch (e) { ok = false; }
      if (ok === false) { announce(S.reverted); return; }
    }
    apply(CC.editOccurrence(rawRef.current, o, patch, scope, tz), label, { announce: said_ });
  }, [apply, onBeforeEventChange, tz, announce, S]);
  const requestEdit = useCallback((o, patch, label, said_) => {
    if (!canEdit(o)) return;
    if (o.recurringId != null || o.recurringEventId != null) setScopeAsk({ kind: 'edit', occ: o, patch, label, said: said_, scope: 'this' });
    else commitEdit(o, patch, 'this', label, said_);
  }, [commitEdit, readOnly]); // eslint-disable-line react-hooks/exhaustive-deps
  const requestDelete = useCallback(list => {
    const occs = list.filter(canEdit);
    if (!occs.length) return;
    if (occs.length === 1 && (occs[0].recurringId != null || occs[0].recurringEventId != null)) { setScopeAsk({ kind: 'delete', occ: occs[0], scope: 'this' }); return; }
    apply(occs.flatMap(o => CC.deleteOccurrence(rawRef.current, o, 'this')), S.deleted, { announce: S.deleted });
    setOpenOcc(null); setSelected(new Set());
  }, [apply, S, readOnly]); // eslint-disable-line react-hooks/exhaustive-deps
  const duplicate = useCallback((o, s = o.startMs, e = o.endMs) => {
    const raw = CC.rawOf(o);
    delete raw.recurringEventId; delete raw.rrule; delete raw.exdates;
    apply([{ op: 'put', event: { ...raw, id: newId(), ...patchTimes(o, s, e) } }], S.duplicated, { announce: S.duplicated });
  }, [apply, patchTimes, S]);
  const createEvent = useCallback((ev, label = S.created) => {
    const e = { id: newId(), calendarId: calendars.find(c => !hidden.has(c.id))?.id ?? calendars[0]?.id, ...ev };
    apply([{ op: 'put', event: e }], label, { announce: S.announceCreate(e.title || S.untitled, '') });
    return e;
  }, [apply, calendars, hidden, S]);

  /* navigation */
  const go = useCallback(n => setDate(CC.shiftDate(effView, date, n, viewOpts), n > 0 ? 'next' : 'prev'), [effView, date, viewOpts.days, setDate]); // eslint-disable-line react-hooks/exhaustive-deps
  const openDay = useCallback(k => { setDate(k); setView('day'); }, [setDate, setView]);
  const findNextFree = useCallback(() => {
    const busy = CC.rangeIndex(P, nowMs, nowMs + 31 * CC.DAY, tz).all.filter(visible);
    const s = CC.nextFreeSlot(busy, nowMs, 30, { tz, start: businessHours.start, end: businessHours.end, days: businessHours.days });
    if (s == null) { setSnack({ label: S.noFree }); announce(S.noFree); return; }
    const k = CC.keyOf(s, tz);
    setDate(k);
    if (!TIMED_VIEWS.includes(view)) setView('day');
    const label = S.freeAt(`${fmt.med(k)} ${fmt.time(s)}`);
    announce(label);
    setQuick({ startMs: s, endMs: s + 30 * 60000, allDay: false, x: null, y: null, hint: label });
  }, [P, nowMs, tz, businessHours, visible, setDate, setView, view, fmt, S, announce]);

  /* title */
  const title = useMemo(() => {
    if (effView === 'year') return firstKey.slice(0, 4);
    if (effView === 'month' || effView === 'list') return fmt.monthYear(date);
    if (effView === 'day' || effView === 'timeline') return size === 'compact' ? fmt.med(date) : fmt.full(date);
    return fmt.range(firstKey, lastKey);
  }, [effView, date, firstKey, lastKey, fmt, size]);

  /* keyboard */
  const searchRef = useRef(null);
  const onKeyDown = e => {
    const k = e.key;
    if (k === 'Escape') {
      if (scopeAsk) setScopeAsk(null); else if (helpOpen) setHelpOpen(false); else if (quick) setQuick(null); else if (editing) setEditing(null);
      else if (openOcc) setOpenOcc(null); else if (morePop) setMorePop(null); else if (menuOpen) setMenuOpen(false); else if (goto) setGoto(null); else if (selected.size) setSelected(new Set());
      return;
    }
    if (isTyping(e.target) || e.defaultPrevented) return;
    const mod = e.ctrlKey || e.metaKey;
    if (mod && k.toLowerCase() === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if (mod && k.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if (mod || (e.altKey && !k.startsWith('Arrow'))) return;
    const sel = [...selected].map(key => idx.all.find(o => o.key === key)).filter(Boolean);
    if (e.altKey && sel.length === 1 && k.startsWith('Arrow')) {
      const o = sel[0]; e.preventDefault();
      if (!canEdit(o)) return;
      const step = (k === 'ArrowUp' || k === 'ArrowDown') ? (o.allDay ? CC.DAY * (k === 'ArrowUp' ? -7 : 7) : slotMinutes * 60000 * (k === 'ArrowUp' ? -1 : 1)) : CC.DAY * ((k === 'ArrowLeft') !== (document.dir === 'rtl') ? -1 : 1);
      const s = o.startMs + step; const en = o.endMs + step;
      requestEdit(o, patchTimes(o, s, en), S.moved, S.announceMove(o.title || S.untitled, `${fmt.med(CC.keyOf(s, tz))}${o.allDay ? '' : ' ' + fmt.time(s)}`));
      return;
    }
    if (e.shiftKey && sel.length === 1 && (k === 'ArrowUp' || k === 'ArrowDown') && !sel[0].allDay) {
      const o = sel[0]; e.preventDefault();
      const en = Math.max(o.startMs + slotMinutes * 60000, o.endMs + (k === 'ArrowUp' ? -1 : 1) * slotMinutes * 60000);
      requestEdit(o, patchTimes(o, o.startMs, en), S.resized, S.announceResize(o.title || S.untitled, fmt.time(en)));
      return;
    }
    if ((k === 'Delete' || k === 'Backspace') && sel.length) { e.preventDefault(); requestDelete(sel); return; }
    const map = { d: 'day', w: 'week', m: 'month', y: 'year', a: 'year', l: 'list', r: resources.length ? 'timeline' : null };
    const lk = k.toLowerCase();
    if (map[lk] && !e.shiftKey) { setView(map[lk]); return; }
    if (lk === 't') { setDate(today); announce(fmt.full(today)); return; }
    if (lk === 'j' || lk === 'n' || k === 'PageDown') { e.preventDefault(); go(1); return; }
    if (lk === 'k' || lk === 'p' || k === 'PageUp') { e.preventDefault(); go(-1); return; }
    if (lk === 'c' && !readOnly) { e.preventDefault(); const s = CC.fromZoned(...CC.parseKey(effView === 'day' ? date : (keys.includes(today) ? today : firstKey)), Math.max(scrollToHour, 9), 0, tz); setQuick({ startMs: s, endMs: s + defaultDuration * 60000, allDay: false }); return; }
    if (k === '/') { e.preventDefault(); setSearchOpen(true); setTimeout(() => searchRef.current?.focus(), 0); return; }
    if (lk === 'g') { e.preventDefault(); setGoto({ text: '' }); return; }
    if (lk === 'f') { e.preventDefault(); findNextFree(); return; }
    if (k === '?') { setHelpOpen(true); return; }
    if (k === '+' || k === '=') { setHourHeight(h => clamp(h + 12, 24, 144)); return; }
    if (k === '-') { setHourHeight(h => clamp(h - 12, 24, 144)); return; }
    if (k === 'Enter' && sel.length === 1 && document.activeElement?.dataset?.evkey) { setOpenOcc(sel[0]); return; }
    if (k.startsWith('Arrow') && document.activeElement?.dataset?.evkey) {
      const els = [...rootRef.current.querySelectorAll('[data-evkey]')];
      const cur = document.activeElement;
      const r0 = cur.getBoundingClientRect();
      const dirx = k === 'ArrowRight' ? 1 : k === 'ArrowLeft' ? -1 : 0; const diry = k === 'ArrowDown' ? 1 : k === 'ArrowUp' ? -1 : 0;
      let best = null; let bd = Infinity;
      for (const el of els) {
        if (el === cur) continue;
        const r = el.getBoundingClientRect();
        const dx = (r.left + r.width / 2) - (r0.left + r0.width / 2); const dy = r.top - r0.top;
        if ((dirx && Math.sign(dx) !== dirx) || (diry && (Math.sign(dy) !== diry || Math.abs(dx) > r0.width))) continue;
        if (dirx && Math.abs(dx) < 4) continue;
        const d = dirx ? Math.abs(dx) * 4 + Math.abs(dy) : Math.abs(dy) + Math.abs(dx) * 4;
        if (d < bd) { bd = d; best = el; }
      }
      if (best) { e.preventDefault(); best.focus(); best.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }
    }
  };
  useEffect(() => { if (autoFocus) rootRef.current?.focus(); }, [autoFocus]);

  /* theme → CSS variables */
  const vars = useMemo(() => {
    const v = { '--cal-h': typeof height === 'number' ? height + 'px' : height, '--hh': hourHeight + 'px', '--cal-font': 'var(--font-plain, Roboto, system-ui, sans-serif)', '--cal-mono': 'var(--font-mono, "Google Sans Mono", "Roboto Mono", monospace)', '--mo-d': '300ms', '--mo-df': '200ms', '--mo-e': 'cubic-bezier(0.2, 0, 0, 1)' };
    for (const [k, val] of Object.entries(colors)) v['--c-' + k] = val;
    const sh = theme.shape || {};
    Object.assign(v, { '--r-xs': (sh.extraSmall ?? 4) + 'px', '--r-s': (sh.small ?? 8) + 'px', '--r-m': (sh.medium ?? 12) + 'px', '--r-l': (sh.large ?? 16) + 'px', '--r-xl': (sh.extraLarge ?? 28) + 'px', '--r-full': '9999px' });
    for (const [k, t] of Object.entries(theme.typescale || {})) { v['--ts-' + k] = `${t.fontWeight || 400} ${t.fontSize}px/${t.lineHeight}px var(--cal-font)`; v['--ls-' + k] = (t.letterSpacing || 0) + 'px'; }
    ELEV.forEach((e, i) => { v['--el-' + i] = e; });
    Object.assign(v, heatVars(colors));
    return v;
  }, [colors, theme.shape, theme.typescale, height, hourHeight]);

  const shared = { S, fmt, tz, locale, today, nowMs, keys, idx, visible, evStyle, colorsFor, calMap, selected, setSelected, setOpenOcc, requestEdit, duplicate, patchTimes, canEdit, readOnly, slotMinutes, defaultDuration, setQuick, holidayMap, openDay, announce, renderEvent, query, density, hourHeight, setHourHeight, onEventClick, size, ws, go, setEditing, setMorePop };
  const panelMode = size === 'expanded' ? 'panel' : 'sheet';
  const viewEl = (() => {
    switch (effView) {
      case 'month': return <MonthView {...shared} date={date} weekNums={weekNums} setDate={setDate} setMorePop={setMorePop} />;
      case 'year': return <YearView {...shared} date={date} setView={setView} setDate={setDate} />;
      case 'list': return <ListView {...shared} date={date} />;
      case 'timeline': return <TimelineView {...shared} date={date} resources={resources} />;
      default: return <TimeGrid {...shared} view={effView} weekNums={weekNums} businessHours={businessHours} secondaryTz={size === 'compact' ? null : secondaryTimeZone} scrollToHour={scrollToHour} loading={loading} />;
    }
  })();
  const viewList = [['day', S.day], ['week', S.week], ['month', S.month], ['year', S.year], ['list', S.list]].concat(resources.length ? [['timeline', S.timeline]] : []);
  const cls = ['mdcal', size, density === 'compact' ? 'dense' : '', reducedMotion ? 'reduce' : '', className].filter(Boolean).join(' ');

  return (
    <div ref={rootRef} className={cls} style={{ ...vars, ...style }} onKeyDown={onKeyDown} tabIndex={-1} role="region" aria-label={props['aria-label'] || `${S.calendar} — ${title}`} aria-busy={loading || undefined}>
      <div className="mdcal-bar" role="toolbar" aria-label={S.views}>
        {sidebarProp !== false && size !== 'compact' && <button className="mdcal-btn icon" onClick={() => setShowSide(s => !s)} aria-label={showSide ? S.hideSidebar : S.showSidebar} aria-pressed={showSide} title={showSide ? S.hideSidebar : S.showSidebar}><Ic n="menu" /></button>}
        <button className="mdcal-btn outlined" onClick={() => { setDate(today, today > date ? 'next' : 'prev'); announce(fmt.full(today)); }} title="T">{S.today}</button>
        <button className="mdcal-btn icon" onClick={() => go(-1)} aria-label={S.prev} title={`${S.prev} (K)`}><Ic n="chevron_left" /></button>
        <button className="mdcal-btn icon" onClick={() => go(1)} aria-label={S.next} title={`${S.next} (J)`}><Ic n="chevron_right" /></button>
        <h2 className="mdcal-title" aria-live="polite">{title}</h2>
        {loading && <span className="sr">{S.loading}</span>}
        <span className="mdcal-sp" />
        {(searchOpen || query || width >= 1320) ? (
          <label className="mdcal-field" style={{ width: size === 'compact' ? '100%' : 240, flex: 'none', order: size === 'compact' ? 10 : 0 }}>
            <Ic n="search" />
            <input ref={searchRef} type="search" value={query} placeholder={S.search} aria-label={S.search} title={S.searchHint} onChange={e => setQuery(e.target.value)} onBlur={() => !query && setSearchOpen(false)} onKeyDown={e => { if (e.key === 'Escape') { setQuery(''); setSearchOpen(false); rootRef.current?.focus(); } if (e.key === 'Enter' && query && effView !== 'list') setView('list'); }} />
          </label>
        ) : <button className="mdcal-btn icon" onClick={() => { setSearchOpen(true); setTimeout(() => searchRef.current?.focus(), 0); }} aria-label={S.search} title={`${S.search} (/)`}><Ic n="search" /></button>}
        <button className="mdcal-btn icon" onClick={() => setGoto({ text: '' })} aria-label={S.goTo} title={`${S.goTo} (G)`}><Ic n="event" /></button>
        {TIMED_VIEWS.includes(effView) && size !== 'compact' && <>
          <button className="mdcal-btn icon" onClick={() => setHourHeight(h => clamp(h - 12, 24, 144))} aria-label={S.zoomOut} title={`${S.zoomOut} (−)`}><Ic n="zoom_out" /></button>
          <button className="mdcal-btn icon" onClick={() => setHourHeight(h => clamp(h + 12, 24, 144))} aria-label={S.zoomIn} title={`${S.zoomIn} (+)`}><Ic n="zoom_in" /></button>
        </>}
        {size === 'compact'
          ? <select className="mdcal-select" value={effView} onChange={e => setView(e.target.value)} aria-label={S.views}>{[['day', S.day], ['days', `${Math.min(nDays, 3)} ${S.days}`], ...viewList.slice(2)].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          : <div className="mdcal-seg" role="group" aria-label={S.views}>{viewList.map(([v, l]) => <button key={v} aria-pressed={view === v || (v === 'week' && (view === 'workweek' || view === 'days'))} onClick={() => setView(v)} title={`${l} (${{ day: 'D', week: 'W', month: 'M', year: 'Y', list: 'L', timeline: 'R' }[v]})`}>{(view === v || (v === 'week' && (view === 'workweek' || view === 'days'))) && <Ic n="check" style={{ fontSize: 18 }} />}{v === 'week' && view === 'workweek' ? S.workweek : v === 'week' && view === 'days' ? `${nDays} ${S.days}` : l}</button>)}</div>}
        <div style={{ position: 'relative' }}>
          <button className="mdcal-btn icon" onClick={() => setMenuOpen(o => !o)} aria-label={S.moreOptions} aria-haspopup="menu" aria-expanded={menuOpen}><Ic n="more_vert" /></button>
          {menuOpen && <Menu S={S} onClose={() => setMenuOpen(false)} items={[
            ['view_week', S.week, () => setView('week'), view === 'week'], ['work', S.workweek, () => setView('workweek'), view === 'workweek'], ['view_column', `${nDays} ${S.days}`, () => setView('days'), view === 'days'],
            null,
            ['weekend', S.hideWeekends, () => setHideWeekends(h => !h), hideWeekends],
            ['tag', S.weekNumbers, () => setWeekNums(w => !w), weekNums],
            ['density_medium', S.compactDensity, () => setDensity(d => (d === 'compact' ? 'comfortable' : 'compact')), density === 'compact'],
            null,
            ['event_available', `${S.nextFree} (F)`, findNextFree],
            ['download', S.export, () => exportICS(idx.all.filter(visible), tz, title)],
            ['upload', S.import, () => importICS(tz, list => { apply(list.map(ev => ({ op: 'put', event: { ...ev, id: ev.id || newId(), calendarId: ev.calendarId ?? calendars[0]?.id } })), S.imported(list.length), { announce: S.imported(list.length) }); })],
            ['print', S.print, () => window.print()],
            ['keyboard', `${S.shortcuts} (?)`, () => setHelpOpen(true)],
          ]} />}
        </div>
      </div>
      <div className="mdcal-body">
        {showSide && sidebarProp !== false && size !== 'compact' && (
          <Sidebar {...shared} P={P} date={date} setDate={setDate} viewKeys={TIMED_VIEWS.includes(effView) ? keys : [date]} calendars={calendars} hidden={hidden} setHidden={setHidden} findNextFree={findNextFree} />
        )}
        <div className="mdcal-main">
          <div className="mdcal-view" key={effView + ':' + firstKey} data-dir={dir || undefined}>{viewEl}</div>
          {fab && !readOnly && <button className="mdcal-fab" onClick={() => { const base = keys.includes(today) || effView === 'list' ? today : (effView === 'month' || effView === 'year' ? date : firstKey); const s = base === today ? Math.ceil((nowMs + 1) / 1800000) * 1800000 : CC.fromZoned(...CC.parseKey(base), 9, 0, tz); setQuick({ startMs: s, endMs: s + defaultDuration * 60000, allDay: false }); }} aria-label={S.newEvent} title={`${S.newEvent} (C)`}><Ic n="add" />{size !== 'compact' && S.newEvent}</button>}
        </div>
        {openOcc && !editing && panelMode === 'panel' && <Details {...shared} occ={openOcc} panel calendars={calendars} onClose={() => setOpenOcc(null)} onEdit={() => setEditing({ occ: openOcc })} onDelete={() => requestDelete([openOcc])} onDuplicate={() => duplicate(openOcc)} />}
        {editing && panelMode === 'panel' && <Editor {...shared} editing={editing} calendars={calendars} onCancel={() => setEditing(null)} onSave={(occ, patch, raw) => { if (occ) { requestEdit(occ, patch, S.updated, S.updated); setOpenOcc(null); } else createEvent(raw); setEditing(null); }} panel />}
      </div>
      {panelMode === 'sheet' && (openOcc || editing) && <>
        <div className="mdcal-scrim" onClick={() => { setOpenOcc(null); setEditing(null); }} />
        <div className="mdcal-sheet" role="dialog" aria-modal="true" aria-label={editing ? S.edit : (openOcc?.title || S.untitled)}>
          {editing
            ? <Editor {...shared} editing={editing} calendars={calendars} onCancel={() => setEditing(null)} onSave={(occ, patch, raw) => { if (occ) { requestEdit(occ, patch, S.updated, S.updated); setOpenOcc(null); } else createEvent(raw); setEditing(null); }} />
            : <Details {...shared} occ={openOcc} calendars={calendars} onClose={() => setOpenOcc(null)} onEdit={() => setEditing({ occ: openOcc })} onDelete={() => requestDelete([openOcc])} onDuplicate={() => duplicate(openOcc)} />}
        </div>
      </>}
      {quick && <QuickCreate {...shared} quick={quick} rootRef={rootRef} onClose={() => setQuick(null)} onCreate={ev => { createEvent(ev); setQuick(null); }} onMore={draft => { setQuick(null); setEditing({ occ: null, draft }); }} />}
      {morePop && <MorePopover {...shared} pop={morePop} rootRef={rootRef} onClose={() => setMorePop(null)} />}
      {goto && <GoTo S={S} today={today} onClose={() => setGoto(null)} onGo={k => { setDate(k); setGoto(null); announce(fmt.full(k)); }} />}
      {scopeAsk && <ScopeDialog S={S} ask={scopeAsk} onCancel={() => setScopeAsk(null)} onConfirm={scope => {
        const a = scopeAsk; setScopeAsk(null);
        if (a.kind === 'edit') commitEdit(a.occ, a.patch, scope, a.label, a.said);
        else { apply(CC.deleteOccurrence(rawRef.current, a.occ, scope), S.deleted, { announce: S.deleted }); setOpenOcc(null); setSelected(new Set()); }
      }} />}
      {helpOpen && <Help S={S} onClose={() => setHelpOpen(false)} />}
      {snack && <div className="mdcal-snack" role="status" onMouseEnter={() => setSnack(s => s && { ...s, ms: 60000 })} onMouseLeave={() => setSnack(s => s && { ...s, ms: 3000 })}>
        <span style={{ flex: 1 }}>{snack.label}</span>
        {snack.undo && <button className="mdcal-btn" onClick={() => { undo(); setSnack(null); }}>{S.undo}</button>}
        <button className="mdcal-btn icon" style={{ color: 'inherit' }} onClick={() => setSnack(null)} aria-label={S.close}><Ic n="close" /></button>
      </div>}
      <div className="sr" aria-live="polite" aria-atomic="true">{said}</div>
    </div>
  );
}

/* ── small surfaces ─────────────────────────────────────────────────────── */
function Menu({ items, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current?.querySelector('button')?.focus();
    const off = e => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    setTimeout(() => document.addEventListener('pointerdown', off), 0);
    return () => document.removeEventListener('pointerdown', off);
  }, [onClose]);
  const onKey = e => {
    const btns = [...ref.current.querySelectorAll('button')]; const i = btns.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
  };
  return (
    <div ref={ref} role="menu" className="mdcal-pop" style={{ right: 0, top: 44, width: 288, padding: '8px 0', gap: 0 }} onKeyDown={onKey}>
      {items.map((it, i) => (it ? (
        <button key={i} role="menuitemcheckbox" aria-checked={it[3] === undefined ? undefined : !!it[3]} className="mdcal-btn" style={{ justifyContent: 'flex-start', borderRadius: 0, height: 48, color: 'var(--c-onSurface)', width: '100%', padding: '0 16px', gap: 12 }} onClick={() => { it[2](); onClose(); }}>
          <Ic n={it[0]} /><span style={{ flex: 1, textAlign: 'start' }}>{it[1]}</span>{it[3] && <Ic n="check" />}
        </button>) : <div key={i} role="separator" style={{ height: 1, background: 'var(--c-outlineVariant)', margin: '8px 0' }} />))}
    </div>
  );
}
function GoTo({ S, today, onGo, onClose }) {
  const [text, setText] = useState('');
  const k = CalendarCore.parseGoTo(text, today);
  return (
    <div className="mdcal-dialog" role="dialog" aria-modal="true" aria-label={S.goTo} style={{ top: 120, transform: 'translateX(-50%)' }}>
      <h2>{S.goTo}</h2>
      <form className="mdcal-form" onSubmit={e => { e.preventDefault(); if (k) onGo(k); }}>
        <label>{S.goToHint}<input autoFocus value={text} onChange={e => setText(e.target.value)} aria-invalid={text && !k ? 'true' : undefined} onKeyDown={e => e.key === 'Escape' && onClose()} /></label>
        <div className="mdcal-actions"><button type="button" className="mdcal-btn" onClick={onClose}>{S.cancel}</button><button className="mdcal-btn filled" disabled={!k}>{k || S.goTo}</button></div>
      </form>
    </div>
  );
}
function ScopeDialog({ S, ask, onCancel, onConfirm }) {
  const [scope, setScope] = useState('this');
  return (<>
    <div className="mdcal-scrim" style={{ zIndex: 49 }} onClick={onCancel} />
    <div className="mdcal-dialog" role="dialog" aria-modal="true" aria-labelledby="mdcal-scope-h">
      <h2 id="mdcal-scope-h">{S.scopeTitle}</h2>
      <div role="radiogroup" aria-label={ask.kind === 'delete' ? S.scopeDelete : S.scopeEdit}>
        <p style={{ margin: '0 0 8px', color: 'var(--c-onSurfaceVariant)' }}>{ask.kind === 'delete' ? S.scopeDelete : S.scopeEdit}</p>
        {[['this', S.scopeThis], ['following', S.scopeFollowing], ['all', S.scopeAll]].map(([v, l], i) => (
          <label className="opt" key={v}><input type="radio" name="mdcal-scope" autoFocus={i === 0} checked={scope === v} onChange={() => setScope(v)} />{l}</label>))}
      </div>
      <div className="mdcal-actions"><button className="mdcal-btn" onClick={onCancel}>{S.cancel}</button><button className={'mdcal-btn filled'} onClick={() => onConfirm(scope)}>{ask.kind === 'delete' ? S.delete : S.save}</button></div>
    </div>
  </>);
}
function Help({ S, onClose }) {
  return (<>
    <div className="mdcal-scrim" style={{ zIndex: 49 }} onClick={onClose} />
    <div className="mdcal-dialog" role="dialog" aria-modal="true" aria-labelledby="mdcal-help-h" style={{ width: 'min(520px, calc(100% - 32px))' }}>
      <h2 id="mdcal-help-h">{S.shortcuts}</h2>
      <div className="mdcal-keys">{S.help.map(([k, d]) => <React.Fragment key={k}><kbd>{k}</kbd><span>{d}</span></React.Fragment>)}</div>
      <div className="mdcal-actions"><button className="mdcal-btn filled" autoFocus onClick={onClose}>{S.close}</button></div>
    </div>
  </>);
}
function anchorStyle(rootRef, x, y, w = 380, h = 260) {
  const r = rootRef.current?.getBoundingClientRect();
  if (!r || x == null) return { left: '50%', top: '50%', transform: 'translate(-50%,-50%)' };
  const left = clamp(x - r.left + 12, 8, r.width - Math.min(w, r.width - 16) - 8);
  const top = clamp(y - r.top - 20, 72, Math.max(72, r.height - h - 8));
  return { left, top };
}
function QuickCreate({ S, fmt, tz, quick, rootRef, onClose, onCreate, onMore, calMap, locale }) {
  const [text, setText] = useState('');
  const parsed = useMemo(() => (text ? CalendarCore.parseQuick(text, quick.startMs, tz, { untitled: S.untitled, defaultMinutes: Math.round((quick.endMs - quick.startMs) / 60000) }) : null), [text, quick, tz, S]);
  const result = () => {
    const p = parsed;
    const base = { title: (p && p.title) || text.trim() || S.untitled, location: (p && p.location) || undefined, resourceId: quick.resourceId };
    if (p && p.hasTime) return { ...base, start: new Date(p.startMs).toISOString(), end: new Date(p.endMs).toISOString() };
    if (p && p.hasDate) return { ...base, start: p.startKey, end: p.endKey, allDay: true };
    if (quick.allDay) return { ...base, start: CalendarCore.keyOf(quick.startMs, tz), end: quick.endKey || CalendarCore.addDays(CalendarCore.keyOf(quick.startMs, tz), 1), allDay: true };
    return { ...base, start: new Date(quick.startMs).toISOString(), end: new Date(quick.endMs).toISOString() };
  };
  const r = result();
  const preview = whenText(CalendarCore.normalize({ id: 'q', ...r }, tz), fmt, S, locale);
  return (<>
    <div className="mdcal-scrim" style={{ background: 'transparent' }} onClick={onClose} />
    <form className="mdcal-pop" role="dialog" aria-label={S.newEvent} style={anchorStyle(rootRef, quick.x, quick.y, 380, 200)} onSubmit={e => { e.preventDefault(); onCreate(r); }}>
      {quick.hint && <div className="when" style={{ color: 'var(--c-primary)' }}>{quick.hint}</div>}
      <input autoFocus value={text} onChange={e => setText(e.target.value)} placeholder={S.title} aria-label={`${S.title}. ${S.quickHint}`} onKeyDown={e => e.key === 'Escape' && onClose()} />
      <div className="when" aria-live="polite"><Ic n="schedule" style={{ fontSize: 16, verticalAlign: '-3px', marginInlineEnd: 6 }} />{preview}{r.location ? ` · ${r.location}` : ''}</div>
      <div className="when">{S.quickHint}</div>
      <div className="mdcal-actions">
        <button type="button" className="mdcal-btn" onClick={() => onMore(r)}>{S.moreOptions}</button>
        <button className="mdcal-btn filled">{S.save}</button>
      </div>
    </form>
  </>);
}
function MorePopover({ S, fmt, pop, rootRef, onClose, idx, visible, evStyle, setOpenOcc, setSelected, openDay }) {
  const items = (idx.byDay.get(pop.key) || []).filter(visible);
  return (<>
    <div className="mdcal-scrim" style={{ background: 'transparent' }} onClick={onClose} />
    <div className="mdcal-pop" role="dialog" aria-label={fmt.full(pop.key)} style={anchorStyle(rootRef, pop.x, pop.y, 300, 360)}>
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button className="mdcal-btn" style={{ paddingInline: 8, color: 'var(--c-onSurface)' }} onClick={() => { onClose(); openDay(pop.key); }}>{fmt.full(pop.key)}</button>
        <span className="mdcal-sp" /><button className="mdcal-btn icon" autoFocus onClick={onClose} aria-label={S.close}><Ic n="close" /></button>
      </div>
      <div className="list">{items.map(o => (
        <button key={o.key} data-evkey={o.key} className={'mdcal-bar-ev' + (o.allDay ? '' : ' dot')} style={evStyle(o)} onClick={() => { setSelected(new Set([o.key])); setOpenOcc(o); onClose(); }}>
          {!o.allDay && <span>{fmt.time(o.startMs)}</span>}<span className="tt">{o.busyOnly ? S.busy : o.title || S.untitled}</span>
        </button>))}</div>
    </div>
  </>);
}
function exportICS(list, tz, name) {
  const text = CalendarCore.toICS(list, tz);
  try {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
    const a = document.createElement('a'); a.href = url; a.download = (String(name).replace(/[^\p{L}\p{N}]+/gu, '-') || 'agenda') + '.ics';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (e) { /* downloads blocked */ }
}
function importICS(tz, done) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.ics,text/calendar';
  inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return; f.text().then(t => done(CalendarCore.parseICS(t, tz))); };
  inp.click();
}

/* ── event block (time grid) ────────────────────────────────────────────── */
function EventBlock({ o, box, S, fmt, evStyle, selected, onPointerDown, onFocus, onDoubleClick, past, calName, locale, renderEvent, canEdit, ghost, dragging, tip, label }) {
  const short = box.h < 38;
  const cls = ['mdcal-ev', short ? 'short' : '', past ? 'past' : '', o.status === 'tentative' ? 'tentative' : '', o.status === 'cancelled' ? 'cancelled' : '', selected ? 'sel' : '', ghost ? 'ghost' : '', dragging ? 'dragging' : '', canEdit ? '' : 'ro'].filter(Boolean).join(' ');
  const t = o.busyOnly ? S.busy : (o.title || S.untitled);
  return (
    <div className={cls} role="button" tabIndex={ghost ? -1 : 0} data-evkey={ghost ? undefined : o.key} aria-label={ghost ? undefined : label || ariaFor(o, fmt, S, calName, locale, renderEvent ? [] : [titleOf(o, S), `${fmt.time(o.startMs)} – ${fmt.time(o.endMs)}`, o.busyOnly ? '' : o.location])} aria-pressed={selected || undefined}
      style={{ ...evStyle(o), top: box.top, height: box.h, left: box.left, width: box.width, zIndex: box.z != null ? 2 + box.z : undefined, '--lines': Math.max(1, Math.floor((box.h - 22) / 20)) }}
      onPointerDown={onPointerDown} onFocus={onFocus} onDoubleClick={onDoubleClick}>
      {tip && <span className="mdcal-tip">{tip}</span>}
      {renderEvent ? renderEvent(o, { short }) : <>
        <span className="t">{t}{' '}</span>
        <span className="m">{o.editable === false && <Ic n="lock" />}{(o.recurringId || o.rrule) && <Ic n="repeat" />}{o.conferenceUrl && <Ic n="videocam" />}{fmt.time(o.startMs)} – {fmt.time(o.endMs)}{o.location && !o.busyOnly && !short ? <> · {o.location}</> : null}</span>
      </>}
      {canEdit && !ghost && !short && <span className="rz" data-resize="1" />}
      {canEdit && !ghost && short && <span className="rz" data-resize="1" style={{ height: 5 }} />}
    </div>
  );
}

/* ── time grid: day, N days, week ───────────────────────────────────────── */
function TimeGrid(props) {
  const { S, fmt, tz, today, nowMs, keys, idx, visible, evStyle, calMap, selected, setSelected, setOpenOcc, requestEdit, duplicate, patchTimes, canEdit, readOnly, slotMinutes,
    defaultDuration, setQuick, holidayMap, openDay, announce, renderEvent, hourHeight, setHourHeight, onEventClick, weekNums, businessHours, secondaryTz, scrollToHour, loading, locale, size } = props;
  const scrollRef = useRef(null); const colsRef = useRef(null); const stripRef = useRef(null);
  const ppm = hourHeight / 60;
  const [scrollY, setScrollY] = useState(0);
  const [viewH, setViewH] = useState(500);
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const [allOpen, setAllOpen] = useState(false);
  const n = keys.length;
  const allDayLike = o => o.allDay || o.endMs - o.startMs >= CalendarCore.DAY;

  /* first scroll: the current time when today is shown, else the working day */
  useLayoutEffect(() => {
    const el = scrollRef.current; if (!el) return;
    const m = keys.includes(today) ? CalendarCore.minutesIntoDay(nowMs, tz) - 90 : scrollToHour * 60;
    el.scrollTop = Math.max(0, m * ppm);
    setViewH(el.clientHeight); setScrollY(el.scrollTop);
  }, [keys[0], n]); // eslint-disable-line react-hooks/exhaustive-deps
  const zoomAnchor = useRef(null);
  useLayoutEffect(() => { // keep the minute under the viewport centre fixed while zooming
    const el = scrollRef.current; if (!el || zoomAnchor.current == null) return;
    el.scrollTop = zoomAnchor.current * ppm - el.clientHeight / 2; zoomAnchor.current = null;
  }, [hourHeight]); // eslint-disable-line react-hooks/exhaustive-deps
  const onWheel = e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const el = scrollRef.current; zoomAnchor.current = (el.scrollTop + el.clientHeight / 2) / ppm;
    setHourHeight(h => clamp(h - Math.sign(e.deltaY) * 8, 24, 144));
  };
  useEffect(() => { const el = scrollRef.current; if (!el) return undefined; el.addEventListener('wheel', onWheel, { passive: false }); return () => el.removeEventListener('wheel', onWheel); });
  const raf = useRef(0);
  const onScroll = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => { const el = scrollRef.current; if (el) { setScrollY(el.scrollTop); setViewH(el.clientHeight); } }); };

  /* per-column data */
  const cols = useMemo(() => keys.map(k => {
    const s0 = CalendarCore.dayStart(k, tz); const s1 = CalendarCore.dayStart(CalendarCore.addDays(k, 1), tz);
    const occs = (idx.byDay.get(k) || []).filter(o => visible(o) && !allDayLike(o));
    const lay = CalendarCore.layoutDay(occs, s0, s1).map(r => {
      const top = r.clipTop ? 0 : CalendarCore.minutesIntoDay(r.occ.startMs, tz);
      const bottom = r.clipBottom ? 1440 : (r.occ.endMs >= s1 ? 1440 : CalendarCore.minutesIntoDay(r.occ.endMs, tz) || 1440);
      return { ...r, top, height: Math.max(bottom - top, 20), label: ariaFor(r.occ, fmt, S, calMap[r.occ.calendarId]?.name, locale, renderEvent ? [] : [titleOf(r.occ, S), `${fmt.time(r.occ.startMs)} – ${fmt.time(r.occ.endMs)}`, r.occ.busyOnly ? '' : r.occ.location]) };
    });
    /* dense clusters: cap the columns and fold the rest into "+N" chips per hour, so 140 meetings in a
       day stay readable and the DOM stays small */
    const MAXC = n === 1 ? 8 : n <= 3 ? 4 : 3;
    const shown = []; const folds = new Map();
    const byCluster = new Map();
    for (const r of lay) { let g = byCluster.get(r.cluster); if (!g) { g = []; byCluster.set(r.cluster, g); } g.push(r); }
    for (const g of byCluster.values()) {
      if (g[0].cols <= MAXC) { shown.push(...g); continue; }
      for (const r of g) {
        if (r.col < MAXC - 1) shown.push({ ...r, cols: MAXC, span: Math.min(r.span, MAXC - 1 - r.col) });
        else { const h = Math.floor(r.top / 60); folds.set(h, (folds.get(h) || 0) + 1); }
      }
    }
    return { k, s0, s1, lay: shown, folds: [...folds], foldCols: MAXC, count: (idx.byDay.get(k) || []).filter(visible).length };
  }), [keys, idx, visible, tz, fmt, S, calMap, locale]); // eslint-disable-line react-hooks/exhaustive-deps
  const bars = useMemo(() => CalendarCore.layoutBars(CalendarCore.queryKeys(idx, keys).filter(o => visible(o) && allDayLike(o)), keys), [idx, keys, visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const lanes = bars.reduce((m, b) => Math.max(m, b.lane + 1), 0);
  const maxLanes = allOpen ? lanes : Math.min(lanes, 3);
  const hiddenBars = lanes > 3 && !allOpen ? bars.filter(b => b.lane >= 2).length : 0;

  /* geometry */
  const pointAt = (x, y) => {
    const r = colsRef.current.getBoundingClientRect();
    const rtl = getComputedStyle(colsRef.current).direction === 'rtl';
    let i = Math.floor(((x - r.left) / r.width) * n); if (rtl) i = n - 1 - i;
    return { day: clamp(i, 0, n - 1), min: clamp((y - r.top) / ppm, 0, 1440) };
  };
  const snap = m => Math.round(m / slotMinutes) * slotMinutes;
  const atMin = (k, m) => { const d = Math.floor(m / 1440); const kk = CalendarCore.addDays(k, d); const r = m - d * 1440; const [y, mo, dd] = CalendarCore.parseKey(kk); return CalendarCore.fromZoned(y, mo, dd, Math.floor(r / 60), Math.round(r % 60), tz); };

  /* drag: create, move, resize — one pointer model for mouse, pen and touch */
  const autoScroll = useRef(0);
  const finish = () => {
    const d = dragRef.current; dragRef.current = null; clearTimeout(d && d.timer); cancelAnimationFrame(autoScroll.current);
    window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onCancel); window.removeEventListener('keydown', onEsc, true);
    setDrag(null);
    return d;
  };
  const compute = (d, x, y) => {
    const p = pointAt(x, y);
    if (d.kind === 'create') {
      const a = d.anchor; const lo = (a.day < p.day || (a.day === p.day && a.min <= p.min)) ? a : p; const hi = lo === a ? p : a;
      const s = atMin(keys[lo.day], Math.floor(lo.min / slotMinutes) * slotMinutes); let e = atMin(keys[hi.day], Math.floor(hi.min / slotMinutes) * slotMinutes + slotMinutes);
      if (e - s < slotMinutes * 60000) e = s + slotMinutes * 60000;
      return { s, e };
    }
    const o = d.occ;
    if (d.kind === 'resize') { const e = atMin(keys[p.day], snap(p.min)); return { s: o.startMs, e: Math.max(o.startMs + slotMinutes * 60000, e) }; }
    const dd = p.day - d.grab.day; const dm = snap(p.min - d.grab.min);
    const startMin = CalendarCore.minutesIntoDay(o.startMs, tz) + dm;
    const s = atMin(CalendarCore.addDays(CalendarCore.keyOf(o.startMs, tz), dd), startMin);
    return { s, e: s + (o.endMs - o.startMs) };
  };
  const onMove = e => {
    const d = dragRef.current; if (!d) return;
    const dist = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
    if (!d.armed) { if (dist > 10) finish(); return; }
    if (!d.moved && dist < 4) return;
    d.moved = true; d.lx = e.clientX; d.ly = e.clientY;
    const el = scrollRef.current; const r = el.getBoundingClientRect();
    const edge = e.clientY < r.top + 40 ? -1 : e.clientY > r.bottom - 40 ? 1 : 0;
    cancelAnimationFrame(autoScroll.current);
    if (edge) { const tick = () => { if (!dragRef.current) return; el.scrollTop += edge * 10; const g = compute(dragRef.current, dragRef.current.lx, dragRef.current.ly); setDrag({ ...dragRef.current, ...g }); autoScroll.current = requestAnimationFrame(tick); }; autoScroll.current = requestAnimationFrame(tick); }
    const g = compute(d, e.clientX, e.clientY);
    d.s = g.s; d.e = g.e;
    setDrag({ ...d, ...g });
  };
  const onUp = e => {
    const d = finish(); if (!d) return;
    if (!d.armed) return;
    if (!d.moved) {
      if (d.kind === 'create') {
        if (readOnly) return;
        const s = atMin(keys[d.anchor.day], Math.floor(d.anchor.min / slotMinutes) * slotMinutes);
        setQuick({ startMs: s, endMs: s + defaultDuration * 60000, allDay: false, x: e.clientX, y: e.clientY });
      } else {
        const multi = e.shiftKey || e.ctrlKey || e.metaKey;
        setSelected(sel => { const nx = new Set(multi ? sel : []); if (multi && nx.has(d.occ.key)) nx.delete(d.occ.key); else nx.add(d.occ.key); return nx; });
        if (!multi) { setOpenOcc(d.occ); onEventClick?.(d.occ); }
      }
      return;
    }
    if (d.kind === 'create') { setQuick({ startMs: d.s, endMs: d.e, allDay: false, x: e.clientX, y: e.clientY }); return; }
    const o = d.occ;
    if (d.s === o.startMs && d.e === o.endMs) return;
    const where = `${fmt.med(CalendarCore.keyOf(d.s, tz))} ${fmt.time(d.s)}`;
    if (d.kind === 'move' && d.dup) duplicate(o, d.s, d.e);
    else if (d.kind === 'move') requestEdit(o, patchTimes(o, d.s, d.e), S.moved, S.announceMove(o.title || S.untitled, where));
    else requestEdit(o, patchTimes(o, d.s, d.e), S.resized, S.announceResize(o.title || S.untitled, fmt.time(d.e)));
  };
  const onCancel = () => finish();
  const onEsc = e => { if (e.key === 'Escape') { e.stopPropagation(); finish(); announce(S.cancel); } };
  const begin = (e, kind, o) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (kind !== 'create' && e.target.closest?.('[data-resize]')) kind = 'resize';
    if (kind !== 'create' && !canEdit(o)) { if (e.pointerType !== 'touch') { setSelected(new Set([o.key])); setOpenOcc(o); onEventClick?.(o); } else { setOpenOcc(o); } return; }
    if (kind === 'create' && readOnly) return;
    const touch = e.pointerType === 'touch';
    const p = pointAt(e.clientX, e.clientY);
    const d = { kind, occ: o, x0: e.clientX, y0: e.clientY, armed: !touch, moved: false, dup: e.altKey, anchor: p, grab: p };
    if (touch) d.timer = setTimeout(() => { d.armed = true; try { navigator.vibrate?.(10); } catch (er) { /* no haptics */ } setDrag({ ...d, s: o ? o.startMs : 0, e: o ? o.endMs : 0 }); }, kind === 'create' ? 500 : 350);
    dragRef.current = d;
    if (!touch) e.preventDefault();
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onCancel); window.addEventListener('keydown', onEsc, true);
  };
  /* swipe between periods on touch, when nothing is being dragged */
  const swipe = useRef(null);
  const onTouchStart = e => { if (e.pointerType === 'touch') swipe.current = { x: e.clientX, y: e.clientY, t: Date.now() }; };
  const onTouchEnd = e => {
    const s = swipe.current; swipe.current = null;
    if (!s || dragRef.current || e.pointerType !== 'touch') return;
    const dx = e.clientX - s.x; const dy = e.clientY - s.y;
    if (Math.abs(dx) > 70 && Math.abs(dy) < 40 && Date.now() - s.t < 600) props.go?.(dx < 0 ? 1 : -1);
  };

  /* strip drag (all-day bars, by whole days) */
  const beginBar = (e, b) => {
    const o = b.occ;
    if (!canEdit(o) || (e.button !== 0 && e.pointerType === 'mouse')) { setSelected(new Set([o.key])); setOpenOcc(o); return; }
    const r = stripRef.current.getBoundingClientRect();
    const dayAt = x => clamp(Math.floor(((x - r.left) / r.width) * n), 0, n - 1);
    const start = dayAt(e.clientX); let cur = start; let moved = false;
    const mv = ev => { const c = dayAt(ev.clientX); if (c !== cur || Math.abs(ev.clientX - e.clientX) > 4) { moved = true; cur = c; setDrag({ kind: 'bar', occ: o, delta: cur - start }); } };
    const up = ev => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); setDrag(null);
      if (!moved || cur === start) { setSelected(new Set([o.key])); setOpenOcc(o); onEventClick?.(o); return; }
      const dms = (cur - start) * CalendarCore.DAY;
      const s = o.allDay ? CalendarCore.dayStart(CalendarCore.addDays(o.startKey, cur - start), tz) : o.startMs + dms;
      const en = o.allDay ? CalendarCore.dayStart(CalendarCore.addDays(o.endKey, cur - start), tz) : o.endMs + dms;
      if (ev.altKey) duplicate(o, s, en); else requestEdit(o, patchTimes(o, s, en), S.moved, S.announceMove(o.title || S.untitled, fmt.med(CalendarCore.keyOf(s, tz))));
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };

  const hours = Array.from({ length: 23 }, (_, i) => i + 1);
  const nowMin = CalendarCore.minutesIntoDay(nowMs, tz);
  const vTop = scrollY / ppm; const vBot = (scrollY + viewH) / ppm;
  const bh = businessHours || null;
  const pct = i => `calc(${(i / n) * 100}% + 1px)`;
  const wkn = CalendarCore.isoWeek(keys[Math.min(3, n - 1)]);
  const ghost = drag && drag.s != null && drag.kind !== 'bar' ? drag : null;
  const ghostCols = ghost ? keys.map((k, i) => {
    const c0 = CalendarCore.dayStart(k, tz); const c1 = CalendarCore.dayStart(CalendarCore.addDays(k, 1), tz);
    if (ghost.e <= c0 || ghost.s >= c1) return null;
    const top = ghost.s <= c0 ? 0 : CalendarCore.minutesIntoDay(ghost.s, tz); const bot = ghost.e >= c1 ? 1440 : CalendarCore.minutesIntoDay(ghost.e, tz);
    return { i, top, h: Math.max(bot - top, 15) };
  }) : [];
  const ghostOcc = ghost ? (ghost.occ ? { ...ghost.occ, startMs: ghost.s, endMs: ghost.e } : { key: 'new', title: S.newEvent, startMs: ghost.s, endMs: ghost.e, color: 'primary' }) : null;

  return (
    <div className="mdcal-grid" onPointerDown={onTouchStart} onPointerUp={onTouchEnd}>
      <div className="mdcal-head" role="row">
        <div className="mdcal-gut" role="columnheader">{weekNums && <span title={S.weekNumber(wkn)}>{S.week_short} {wkn}</span>}<span style={{ fontSize: 10, opacity: .8 }}>{shortTz(tz, nowMs, locale)}</span></div>
        {secondaryTz && <div className="mdcal-gut" role="presentation" style={{ alignItems: 'flex-start' }}><span style={{ fontSize: 10 }}>{shortTz(secondaryTz, nowMs, locale)}</span></div>}
        {keys.map(k => {
          const hol = holidayMap && holidayMap.get(k);
          const c = cols.find(x => x.k === k).count;
          return (
            <button key={k} role="columnheader" className={'mdcal-dh' + (k === today ? ' today' : '')} onClick={() => openDay(k)} aria-label={`${S.dayView(fmt.full(k))}${c ? ', ' + S.events(c) : ''}${hol ? ', ' + hol.name : ''}`} aria-current={k === today ? 'date' : undefined}>
              <span className="wd">{fmt.wd(k)}</span><span className="num">{fmt.dnum(k)}</span>
              {hol ? <span className="hol" title={hol.name}>{hol.name}</span> : (n > 1 && c > 0 && size !== 'compact' ? <span className="cnt">{S.events(c)}</span> : null)}
            </button>);
        })}
      </div>
      {(lanes > 0 || !readOnly) && (
        <div className="mdcal-allday">
          <div className="mdcal-gut" style={{ justifyContent: 'flex-start', paddingTop: 6 }}>
            {lanes > 3 ? <button className="mdcal-btn icon" style={{ width: 32, height: 24 }} onClick={() => setAllOpen(o => !o)} aria-expanded={allOpen} aria-label={allOpen ? S.close : S.more(hiddenBars)}><Ic n={allOpen ? 'expand_less' : 'expand_more'} /></button> : <span>{S.allDay}</span>}
          </div>
          {secondaryTz && <div className="mdcal-gut" />}
          <div className="lanes" ref={stripRef} style={{ height: Math.max(1, maxLanes + (hiddenBars ? 1 : 0)) * 24 + 6 }}
            onDoubleClick={e => { if (readOnly || e.target !== e.currentTarget) return; const r = e.currentTarget.getBoundingClientRect(); const k = keys[clamp(Math.floor(((e.clientX - r.left) / r.width) * n), 0, n - 1)]; setQuick({ startMs: CalendarCore.dayStart(k, tz), endMs: CalendarCore.dayStart(CalendarCore.addDays(k, 1), tz), allDay: true, endKey: CalendarCore.addDays(k, 1), x: e.clientX, y: e.clientY }); }}>
            {bars.filter(b => b.lane < (lanes > 3 && !allOpen ? 2 : maxLanes)).map(b => {
              const o = b.occ; const moving = drag && drag.kind === 'bar' && drag.occ.key === o.key;
              const st = clamp(b.start + (moving ? drag.delta : 0), 0, n - 1);
              const past = o.endMs <= nowMs;
              return (
                <button key={o.key} data-evkey={o.key} className={['mdcal-bar-ev', b.clipStart ? 'clipS' : '', b.clipEnd ? 'clipE' : '', past ? 'past' : '', o.status || '', selected.has(o.key) ? 'sel' : '', moving ? 'ghost' : ''].join(' ')}
                  style={{ ...evStyle(o), top: 3 + b.lane * 24, left: pct(st), width: `calc(${(Math.min(b.span, n - st) / n) * 100}% - 4px)` }}
                  aria-label={ariaFor(o, fmt, S, calMap[o.calendarId]?.name, locale, [titleOf(o, S)])} onPointerDown={e => beginBar(e, b)} onFocus={() => setSelected(new Set([o.key]))} onKeyDown={e => e.key === 'Enter' && setOpenOcc(o)}>
                  {b.clipStart && <Ic n="chevron_left" style={{ fontSize: 16 }} />}<span className="tt">{o.busyOnly ? S.busy : o.title || S.untitled}</span>{b.clipEnd && <Ic n="chevron_right" style={{ fontSize: 16 }} />}
                </button>);
            })}
            {hiddenBars > 0 && <button className="mdcal-moreb" style={{ top: 3 + 2 * 24, left: 0 }} onClick={() => setAllOpen(true)}>{S.more(hiddenBars)}</button>}
          </div>
        </div>
      )}
      <div className="mdcal-scroll" ref={scrollRef} onScroll={onScroll}>
        <div className="mdcal-tg" style={{ height: 24 * hourHeight }}>
          <div className="mdcal-hours" aria-hidden="true">{hours.map(h => <span key={h} style={{ top: h * hourHeight }}>{fmt.hour(h)}</span>)}</div>
          {secondaryTz && <div className="mdcal-hours alt" aria-hidden="true">{hours.map(h => { const ms = CalendarCore.fromZoned(...CalendarCore.parseKey(keys[0]), h, 0, tz); return <span key={h} style={{ top: h * hourHeight }}>{new Intl.DateTimeFormat(locale, { timeZone: secondaryTz, hour: 'numeric', minute: fmt.h12 ? undefined : '2-digit', hour12: fmt.h12 }).format(ms)}</span>; })}</div>}
          <div className="mdcal-cols" ref={colsRef} role="grid" aria-label={S.calendar}>
            {cols.map((c, i) => {
              const wd = CalendarCore.weekday(c.k);
              const working = bh && bh.days.includes(wd);
              const above = c.lay.filter(r => r.top + r.height < vTop).length; const below = c.lay.filter(r => r.top > vBot).length;
              return (
                <div key={c.k} role="gridcell" aria-label={fmt.full(c.k)} className={'mdcal-col' + (wd % 6 === 0 ? ' weekend' : '')} onPointerDown={e => { if (e.target === e.currentTarget || e.target.classList.contains('mdcal-off')) begin(e, 'create', null); }}>
                  {bh && (working ? <>
                    <div className="mdcal-off" style={{ top: 0, height: bh.start * hourHeight }} />
                    <div className="mdcal-off" style={{ top: bh.end * hourHeight, bottom: 0 }} />
                  </> : <div className="mdcal-off" style={{ top: 0, bottom: 0, opacity: .6 }} />)}
                  {loading && !c.lay.length && [9, 11.5, 14].map(h => <div key={h} className="mdcal-skel" style={{ top: h * hourHeight, height: hourHeight * 0.9 }} />)}
                  {c.lay.map((r, j) => {
                    const o = r.occ; const w = 100 / r.cols;
                    const isDrag = drag && drag.occ && drag.occ.key === o.key && drag.moved;
                    return <EventBlock key={o.key} o={o} S={S} fmt={fmt} locale={locale} evStyle={evStyle} renderEvent={renderEvent} calName={calMap[o.calendarId]?.name} label={r.label}
                      box={{ top: r.top * ppm + 1, h: r.height * ppm - 2, left: `calc(${r.col * w}% + 2px)`, width: r.col + r.span === r.cols ? `calc(${r.span * w}% - 8px)` : `calc(${(r.span + (n > 3 ? 0.6 : 0.3)) * w}% - 2px)`, z: r.col }}
                      selected={selected.has(o.key)} past={o.endMs <= nowMs} canEdit={canEdit(o)} dragging={isDrag}
                      onPointerDown={e => { e.stopPropagation(); begin(e, 'move', o); }} onFocus={() => setSelected(s => (s.has(o.key) && s.size === 1 ? s : new Set([o.key])))} onDoubleClick={() => canEdit(o) && props.setEditing?.({ occ: o })} />;
                  })}
                  {c.folds.map(([h, cnt]) => <button key={'f' + h} className="mdcal-moreb" style={{ top: h * hourHeight + 2, left: `calc(${((c.foldCols - 1) / c.foldCols) * 100}% + 2px)`, right: 4, height: Math.min(hourHeight - 4, 24), zIndex: 7, background: 'var(--c-secondaryContainer)', color: 'var(--c-onSecondaryContainer)', borderRadius: 'var(--r-s)', padding: '0 6px' }} onClick={e => props.setMorePop?.({ key: c.k, x: e.clientX, y: e.clientY })} aria-label={S.more(cnt)}>+{cnt}</button>)}
                  {ghostCols[i] && <EventBlock o={ghostOcc} S={S} fmt={fmt} locale={locale} evStyle={evStyle} ghost
                    tip={i === ghostCols.findIndex(Boolean) ? `${fmt.time(ghost.s)} – ${fmt.time(ghost.e)}${ghost.dup ? ' +' : ''}` : null}
                    box={{ top: ghostCols[i].top * ppm + 1, h: ghostCols[i].h * ppm - 2, left: '2px', width: 'calc(100% - 8px)' }} />}
                  {c.k === today && <div className="mdcal-now" style={{ top: nowMin * ppm }} aria-hidden="true" />}
                  {above > 0 && <button className="mdcal-ovf" style={{ top: scrollY + 4 }} onClick={() => { scrollRef.current.scrollTop = Math.max(0, (Math.max(...c.lay.filter(r => r.top + r.height < vTop).map(r => r.top)) - 30) * ppm); }} aria-label={S.above(above)}><Ic n="arrow_upward" style={{ fontSize: 14 }} />{above}</button>}
                  {below > 0 && <button className="mdcal-ovf" style={{ top: scrollY + viewH - 28 }} onClick={() => { scrollRef.current.scrollTop = Math.min(...c.lay.filter(r => r.top > vBot).map(r => r.top)) * ppm - 30; }} aria-label={S.below(below)}><Ic n="arrow_downward" style={{ fontSize: 14 }} />{below}</button>}
                </div>);
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
function shortTz(tz, ms, locale) {
  try { return new Intl.DateTimeFormat(locale, { timeZone: tz, timeZoneName: 'short' }).formatToParts(ms).find(p => p.type === 'timeZoneName')?.value || tz; } catch (e) { return tz; }
}

/* ── month ──────────────────────────────────────────────────────────────── */
function MonthView(props) {
  const { S, fmt, tz, today, nowMs, keys, idx, visible, evStyle, calMap, selected, setSelected, setOpenOcc, requestEdit, duplicate, patchTimes, canEdit, readOnly, setQuick, holidayMap, openDay,
    date, weekNums, setDate, setMorePop, locale, ws, onEventClick } = props;
  const month = date.slice(0, 7);
  const weeks = [];
  for (let i = 0; i < 6; i++) { const w = keys.slice(i * 7, i * 7 + 7); if (i === 5 && w[0].slice(0, 7) !== month) break; weeks.push(w); }
  const rowsRef = useRef(null);
  const [rowH, setRowH] = useState(110);
  useLayoutEffect(() => {
    const el = rowsRef.current; if (!el) return undefined;
    const set = () => setRowH(el.clientHeight / weeks.length);
    set();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect();
  }, [weeks.length]);
  const limit = Math.max(1, Math.floor((rowH - 34) / 24));
  const [focusKey, setFocusKey] = useState(keys.includes(date) ? date : today);
  const [drop, setDrop] = useState(null);
  const names = fmt.wdNames(ws);
  const moveFocus = k => { setFocusKey(k); if (k.slice(0, 7) !== month) setDate(k); setTimeout(() => rowsRef.current?.querySelector(`[data-daykey="${k}"]`)?.focus(), 0); };
  const onCellKey = (e, k) => {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (d && !e.altKey && e.target === e.currentTarget) { e.preventDefault(); moveFocus(CalendarCore.addDays(k, document.dir === 'rtl' && Math.abs(d) === 1 ? -d : d)); return; }
    if (e.key === 'Home' && e.target === e.currentTarget) { e.preventDefault(); moveFocus(CalendarCore.startOfWeek(k, ws)); }
    if (e.key === 'End' && e.target === e.currentTarget) { e.preventDefault(); moveFocus(CalendarCore.addDays(CalendarCore.startOfWeek(k, ws), 6)); }
    if (e.key === 'Enter' && e.target === e.currentTarget) { e.preventDefault(); openDay(k); }
  };
  const beginBar = (e, o) => {
    if (!canEdit(o) || (e.button !== 0 && e.pointerType === 'mouse')) { setSelected(new Set([o.key])); setOpenOcc(o); onEventClick?.(o); return; }
    e.stopPropagation();
    const x0 = e.clientX; const y0 = e.clientY; let moved = false; let target = null;
    const grabEl = document.elementFromPoint(x0, y0)?.closest('[data-daykey]'); const grab = grabEl ? grabEl.dataset.daykey : o.startKey;
    const mv = ev => { if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 5) return; moved = true; const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-daykey]'); target = el ? el.dataset.daykey : target; setDrop(target ? { key: target, occ: o } : null); };
    const up = ev => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); setDrop(null);
      if (!moved) { const multi = ev.shiftKey || ev.ctrlKey || ev.metaKey; setSelected(s => { const nx = new Set(multi ? s : []); nx.add(o.key); return nx; }); if (!multi) { setOpenOcc(o); onEventClick?.(o); } return; }
      if (!target || target === grab) return;
      const dd = CalendarCore.diffDays(grab, target);
      const s = o.allDay ? CalendarCore.dayStart(CalendarCore.addDays(o.startKey, dd), tz) : shiftWall(o.startMs, dd, tz);
      const en = o.allDay ? CalendarCore.dayStart(CalendarCore.addDays(o.endKey, dd), tz) : s + (o.endMs - o.startMs);
      if (ev.altKey) duplicate(o, s, en); else requestEdit(o, patchTimes(o, s, en), S.moved, S.announceMove(o.title || S.untitled, fmt.med(CalendarCore.keyOf(s, tz))));
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  return (
    <div className="mdcal-month" style={{ '--cols': 7, '--rows': weeks.length, '--wkcol': weekNums ? '36px' : '0px' }}>
      <div className="mdcal-mhead" aria-hidden="true">{weekNums && <div />}{names.map(w => <div key={w}>{w}</div>)}</div>
      <div className="mdcal-mrows" ref={rowsRef} role="grid" aria-label={fmt.monthYear(date)}>
        {weeks.map(w => {
          const occs = CalendarCore.queryKeys(idx, w).filter(visible);
          const items = CalendarCore.layoutBars(occs, w);
          const dayCount = w.map(k => (idx.byDay.get(k) || []).filter(visible).length);
          const aggregate = dayCount.some(c => c > limit * 4);
          const maxLane = w.map((_, i) => items.filter(b => b.start <= i && i < b.start + b.span).reduce((m, b) => Math.max(m, b.lane + 1), 0));
          const cap = w.map((_, i) => (maxLane[i] > limit ? limit - 1 : limit));
          const shownCap = b => Math.min(...cap.slice(b.start, b.start + b.span));
          const hiddenPer = w.map((_, i) => items.filter(b => b.start <= i && i < b.start + b.span && b.lane >= shownCap(b)).length);
          const usedLanes = w.map((_, i) => items.filter(b => b.start <= i && i < b.start + b.span && b.lane < shownCap(b)).reduce((m, b) => Math.max(m, b.lane + 1), 0));
          return (
            <div className="mdcal-mrow" role="row" key={w[0]}>
              {weekNums && <div className="mdcal-wk" role="rowheader">{CalendarCore.isoWeek(w[1])}</div>}
              {w.map((k, i) => {
                const hol = holidayMap && holidayMap.get(k);
                return (
                  <div key={k} role="gridcell" data-daykey={k} tabIndex={k === focusKey ? 0 : -1} aria-selected={k === date} aria-current={k === today ? 'date' : undefined}
                    aria-label={`${fmt.full(k)}${dayCount[i] ? ', ' + S.events(dayCount[i]) : ''}${hol ? ', ' + hol.name : ''}`}
                    className={['mdcal-cell', k.slice(0, 7) !== month ? 'out' : '', k === today ? 'today' : '', CalendarCore.weekday(k) % 6 === 0 ? 'wknd' : '', drop && drop.key === k ? 'drop' : ''].join(' ')}
                    onFocus={() => setFocusKey(k)} onKeyDown={e => onCellKey(e, k)}
                    onClick={e => { if (readOnly || e.target !== e.currentTarget) return; setQuick({ startMs: CalendarCore.dayStart(k, tz), endMs: CalendarCore.dayStart(CalendarCore.addDays(k, 1), tz), allDay: true, endKey: CalendarCore.addDays(k, 1), x: e.clientX, y: e.clientY }); }}>
                    <button className="dn" tabIndex={-1} onClick={() => openDay(k)} aria-hidden="true">{k.endsWith('-01') ? `${fmt.dnum(k)} ${fmt.monthShort(k)}` : fmt.dnum(k)}</button>
                    {hol && <span className="hol" title={hol.name}>{hol.name}</span>}
                    {aggregate && dayCount[i] > 0 && <button className="mdcal-agg" style={{ left: 4, top: 34 }} onClick={e => setMorePop({ key: k, x: e.clientX, y: e.clientY })}>{S.events(dayCount[i])}</button>}
                    {!aggregate && hiddenPer[i] > 0 && <button className="mdcal-moreb" style={{ top: 32 + usedLanes[i] * 24, left: 2, right: 2 }} onClick={e => setMorePop({ key: k, x: e.clientX, y: e.clientY })}>{S.more(hiddenPer[i])}</button>}
                  </div>);
              })}
              {!aggregate && <div style={{ position: 'absolute', inset: 0, left: weekNums ? 36 : 0, pointerEvents: 'none' }}>
                {items.filter(b => b.lane < shownCap(b)).map(b => {
                  const o = b.occ; const bar = o.allDay || b.span > 1 || o.endMs - o.startMs >= CalendarCore.DAY;
                  const cls = ['mdcal-bar-ev', bar ? '' : 'dot', b.clipStart ? 'clipS' : '', b.clipEnd ? 'clipE' : '', o.endMs <= nowMs ? 'past' : '', o.status || '', selected.has(o.key) ? 'sel' : ''].join(' ');
                  return (
                    <button key={o.key} data-evkey={o.key} className={cls} style={{ ...evStyle(o), pointerEvents: 'auto', top: 32 + b.lane * 24, left: `calc(${(b.start / 7) * 100}% + 3px)`, width: `calc(${(b.span / 7) * 100}% - 6px)`, opacity: drop && drop.occ.key === o.key ? 0.4 : undefined }}
                      aria-label={ariaFor(o, fmt, S, calMap[o.calendarId]?.name, locale, bar ? [titleOf(o, S)] : [fmt.time(o.startMs), titleOf(o, S)])} onPointerDown={e => beginBar(e, o)} onFocus={() => setSelected(new Set([o.key]))} onKeyDown={e => e.key === 'Enter' && setOpenOcc(o)}>
                      {!bar && <span style={{ flex: 'none', opacity: .85 }}>{fmt.time(o.startMs)}{' '}</span>}
                      {(o.recurringId || o.rrule) && bar && <Ic n="repeat" style={{ fontSize: 14 }} />}
                      <span className="tt">{o.busyOnly ? S.busy : o.title || S.untitled}</span>
                    </button>);
                })}
              </div>}
            </div>);
        })}
      </div>
    </div>
  );
}
function shiftWall(ms, days, tz) {
  const z = CalendarCore.zoned(ms, tz); const k = CalendarCore.addDays(CalendarCore.keyFromParts(z.y, z.m, z.d), days); const [y, m, d] = CalendarCore.parseKey(k);
  return CalendarCore.fromZoned(y, m, d, z.h, z.mi, tz);
}

/* ── year (heat map) ────────────────────────────────────────────────────── */
function YearView({ S, fmt, today, idx, visible, date, setView, setDate, ws, holidayMap }) {
  const y = +date.slice(0, 4);
  const counts = useMemo(() => { const m = new Map(); for (const [k, v] of idx.byDay) { let c = 0; for (const o of v) if (visible(o)) c++; if (c) m.set(k, c); } return m; }, [idx, visible]);
  const levels = [0, 1, 3, 6, 10];
  const lvl = c => (c >= 10 ? 4 : c >= 6 ? 3 : c >= 3 ? 2 : c >= 1 ? 1 : 0);
  const names = fmt.wdNames(ws);
  return (
    <div className="mdcal-year" role="grid" aria-label={String(y)}>
      {Array.from({ length: 12 }, (_, m) => {
        const first = CalendarCore.keyFromParts(y, m, 1);
        const start = CalendarCore.startOfWeek(first, ws);
        const cells = Array.from({ length: 42 }, (_, i) => CalendarCore.addDays(start, i));
        const rows = cells[35].slice(0, 7) === first.slice(0, 7) ? 6 : 5;
        const total = cells.filter(k => k.slice(0, 7) === first.slice(0, 7)).reduce((s, k) => s + (counts.get(k) || 0), 0);
        return (
          <section className="mdcal-ym" key={m} aria-label={`${fmt.monthYear(first)}, ${S.events(total)}`}>
            <h4><button onClick={() => { setDate(first); setView('month'); }}>{fmt.month(first)}</button> <span style={{ font: 'var(--ts-labelSmall)', color: 'var(--c-onSurfaceVariant)' }}>{total ? S.events(total) : ''}</span></h4>
            <div className="mdcal-yg">
              {names.map(n => <span className="wd" key={n} aria-hidden="true">{n.slice(0, 1).toUpperCase()}</span>)}
              {cells.slice(0, rows * 7).map(k => {
                if (k.slice(0, 7) !== first.slice(0, 7)) return <span key={k} />;
                const c = counts.get(k) || 0; const hol = holidayMap && holidayMap.get(k);
                return <button key={k} className={k === today ? 'today' : ''} data-lvl={lvl(c)} style={{ '--hb': `var(--heat-${lvl(c)})`, '--hf': `var(--heatf-${lvl(c)})` }} title={`${fmt.full(k)}: ${S.events(c)}${hol ? ' · ' + hol.name : ''}`} aria-label={`${fmt.full(k)}, ${S.events(c)}${hol ? ', ' + hol.name : ''}`} onClick={() => { setDate(k); setView('day'); }}>{fmt.dnum(k)}</button>;
              })}
            </div>
          </section>);
      })}
      <div className="mdcal-legend" aria-label={S.heat}><span>{S.lessDense}</span>{levels.map((_, i) => <i key={i} style={{ background: `var(--heat-${i})` }} />)}<span>{S.moreDense}</span><span style={{ marginInlineStart: 12 }}>{S.heat}</span></div>
    </div>
  );
}

/* ── list (agenda), virtualised ─────────────────────────────────────────── */
function ListView({ S, fmt, tz, today, nowMs, idx, visible, evStyle, calMap, selected, setSelected, setOpenOcc, date, query, locale, density, onEventClick }) {
  const [groupBy, setGroupBy] = useState('day');
  const [sortBy, setSortBy] = useState('start');
  const ref = useRef(null);
  const [scroll, setScroll] = useState({ top: 0, h: 600 });
  const RH = density === 'compact' ? 48 : 60; const HH = 40; const NH = 24;
  const rows = useMemo(() => {
    const occs = idx.all.filter(visible);
    const groups = new Map();
    const gkey = o => (groupBy === 'week' ? CalendarCore.startOfWeek(o.startKey, 1) : groupBy === 'calendar' ? String(o.calendarId ?? '') : o.startKey);
    for (const o of occs) { const k = gkey(o); let g = groups.get(k); if (!g) { g = []; groups.set(k, g); } g.push(o); }
    const cmp = sortBy === 'title' ? (a, b) => String(a.title).localeCompare(String(b.title), locale) : sortBy === 'duration' ? (a, b) => (b.endMs - b.startMs) - (a.endMs - a.startMs) : CalendarCore.byStart;
    const keysSorted = [...groups.keys()].sort((a, b) => (groupBy === 'calendar' ? String(calMap[a]?.name || a).localeCompare(String(calMap[b]?.name || b), locale) : a < b ? -1 : 1));
    const out = []; let y = 0; let nowPlaced = groupBy !== 'day';
    for (const k of keysSorted) {
      const items = groups.get(k).sort(cmp);
      out.push({ type: 'header', key: k, top: y, height: HH, count: items.length }); y += HH;
      for (const o of items) {
        if (!nowPlaced && k === today && !o.allDay && o.startMs > nowMs) { out.push({ type: 'now', top: y, height: NH }); y += NH; nowPlaced = true; }
        if (!nowPlaced && k > today) { out.splice(out.length - 1, 0, { type: 'now', top: y - HH, height: NH }); out[out.length - 1].top += NH; y += NH; nowPlaced = true; }
        out.push({ type: 'event', key: k, o, top: y, height: RH }); y += RH;
      }
      if (!nowPlaced && k === today) { out.push({ type: 'now', top: y, height: NH }); y += NH; nowPlaced = true; }
    }
    out.total = y;
    return out;
  }, [idx, visible, groupBy, sortBy, today, nowMs, RH, calMap, locale]);
  const fixTops = useMemo(() => { let y = 0; for (const r of rows) { r.top = y; y += r.height; } rows.total = y; return rows; }, [rows]);
  useLayoutEffect(() => { // open at `date` (or the first day after it)
    const el = ref.current; if (!el) return;
    const target = groupBy === 'day' ? fixTops.find(r => r.type === 'header' && r.key >= date) : null;
    el.scrollTop = target ? target.top : 0;
    setScroll({ top: el.scrollTop, h: el.clientHeight });
  }, [date, groupBy]); // eslint-disable-line react-hooks/exhaustive-deps
  const raf = useRef(0);
  const onScroll = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => { const el = ref.current; if (el) setScroll({ top: el.scrollTop, h: el.clientHeight }); }); };
  const [a, b] = CalendarCore.visibleRange(fixTops, scroll.top, scroll.h, 6);
  let stickyHeader = null;
  for (let i = Math.min(a + 6, fixTops.length - 1); i >= 0; i--) if (fixTops[i] && fixTops[i].type === 'header' && fixTops[i].top <= scroll.top) { stickyHeader = fixTops[i]; break; }
  const headLabel = r => (groupBy === 'calendar' ? (calMap[r.key]?.name || r.key || S.calendar) : groupBy === 'week' ? `${S.week} ${CalendarCore.isoWeek(r.key)} · ${fmt.range(r.key, CalendarCore.addDays(r.key, 6))}` : fmt.full(r.key));
  const Header = ({ r, style }) => <div className={'mdcal-lh' + (groupBy === 'day' && r.key === today ? ' today' : '')} style={style} role="heading" aria-level={3}>{headLabel(r)}<span className="c">{S.events(r.count)}</span></div>;
  return (<>
    <div className="mdcal-ltools">
      <label>{S.groupBy} <select className="mdcal-select" style={{ height: 32 }} value={groupBy} onChange={e => setGroupBy(e.target.value)}><option value="day">{S.byDay}</option><option value="week">{S.byWeek}</option><option value="calendar">{S.byCalendar}</option></select></label>
      <label>{S.sortBy} <select className="mdcal-select" style={{ height: 32 }} value={sortBy} onChange={e => setSortBy(e.target.value)}><option value="start">{S.byStart}</option><option value="duration">{S.byDuration}</option><option value="title">{S.byTitle}</option></select></label>
      <span className="mdcal-sp" /><span aria-live="polite">{S.events(fixTops.filter(r => r.type === 'event').length)}</span>
    </div>
    <div className="mdcal-list" ref={ref} onScroll={onScroll} role="feed" aria-busy="false" aria-label={S.list}>
      {!fixTops.length ? <div className="mdcal-empty"><Ic n={query ? 'search_off' : 'event_available'} /><b>{S.noEvents}</b><span>{query ? S.searchHint : S.noEventsHint}</span></div> : <>
        {stickyHeader && <div className="mdcal-sticky" aria-hidden="true"><Header r={stickyHeader} /></div>}
        <div style={{ height: fixTops.total, position: 'relative' }}>
          {fixTops.slice(a, b).map(r => {
            if (r.type === 'header') return <Header key={'h' + r.key} r={r} style={{ top: r.top, height: r.height }} />;
            if (r.type === 'now') return <div key="now" className="mdcal-lnow" style={{ top: r.top, height: r.height }}>{S.now} · {fmt.time(nowMs)}</div>;
            const o = r.o; const cal = calMap[o.calendarId];
            const meta = [o.busyOnly ? null : o.location, cal?.name, o.attendees?.length ? S.attendees(o.attendees.length) : null, o.status === 'tentative' ? S.tentative : null, o.status === 'cancelled' ? S.cancelled : null].filter(Boolean).join(' · ');
            const time = o.allDay ? S.allDay : `${fmt.time(o.startMs)} – ${fmt.time(o.endMs)}`;
            const tm = groupBy === 'day' ? time : `${fmt.short(o.startKey)} · ${time}`;
            /* the meta line, item by item, so the name does not repeat the place and calendar after it */
            const metaShown = density === 'compact' ? [] : [o.busyOnly ? null : o.location, cal?.name, o.attendees?.length ? S.attendees(o.attendees.length) : null, o.status === 'tentative' ? S.tentative : null, o.status === 'cancelled' ? S.cancelled : null];
            return (
              <button key={o.key} data-evkey={o.key} className={['mdcal-lr', o.endMs <= nowMs ? 'past' : '', o.status || '', selected.has(o.key) ? 'sel' : ''].join(' ')} style={{ ...evStyle(o), top: r.top, height: r.height }}
                aria-label={ariaFor(o, fmt, S, cal?.name, locale, [tm, titleOf(o, S), ...metaShown])} onFocus={() => setSelected(new Set([o.key]))} onClick={() => { setSelected(new Set([o.key])); setOpenOcc(o); onEventClick?.(o); }}>
                <span className="tm">{tm}{' '}</span>
                <span className="sw" />
                <span className="tx"><b>{o.busyOnly ? S.busy : highlight(o.title || S.untitled, query)}{meta && density !== 'compact' ? ' ' : null}</b>{meta && density !== 'compact' && <span>{highlight(meta, query)}</span>}</span>
                {(o.recurringId || o.rrule) && <Ic n="repeat" label={S.recurring} />}{o.conferenceUrl && <Ic n="videocam" label={S.video} />}
              </button>);
          })}
        </div>
      </>}
    </div>
  </>);
}

/* ── resource timeline, virtualised on both axes ────────────────────────── */
function TimelineView({ S, fmt, tz, today, nowMs, idx, visible, evStyle, calMap, selected, setSelected, setOpenOcc, requestEdit, patchTimes, canEdit, date, resources, hourHeight, locale, slotMinutes, setQuick, readOnly, onEventClick }) {
  const ref = useRef(null);
  const [sc, setSc] = useState({ x: 0, y: 0, w: 1000, h: 600 });
  const HW = Math.round(hourHeight * 2); const RW = 200; const RH = 56; const GH = 28;
  const d0 = CalendarCore.dayStart(date, tz);
  const byRes = useMemo(() => {
    const m = new Map();
    for (const o of (idx.byDay.get(date) || [])) { if (!visible(o)) continue; const k = String(o.resourceId); let l = m.get(k); if (!l) { l = []; m.set(k, l); } l.push(o); }
    for (const l of m.values()) { const ends = []; for (const o of l.sort((a, b) => a.startMs - b.startMs)) { let i = ends.findIndex(e => e <= o.startMs); if (i < 0) { i = ends.length; ends.push(0); } ends[i] = o.endMs; o._lane = i; } l.lanes = ends.length; }
    return m;
  }, [idx, date, visible]);
  /* Overlapping bookings stack in the row. It grows so each bar keeps one title line (labelLarge, 20px, plus its
     borders and gap): four bookings at once no longer squeeze a bar to 10px. Same rule as the native Calendar. */
  const LANE = 24;
  const rows = useMemo(() => {
    const out = []; let y = 0; let g = null;
    for (const r of resources) {
      if (r.group && r.group !== g) { g = r.group; out.push({ type: 'group', name: g, top: y, height: GH }); y += GH; }
      const height = Math.max(RH, 8 + Math.max(1, byRes.get(String(r.id))?.lanes || 1) * LANE);
      out.push({ type: 'res', r, top: y, height }); y += height;
    }
    out.total = y; return out;
  }, [resources, byRes]);
  useLayoutEffect(() => { const el = ref.current; if (!el) return; el.scrollLeft = Math.max(0, ((date === today ? CalendarCore.minutesIntoDay(nowMs, tz) / 60 : 8) - 1) * HW); setSc({ x: el.scrollLeft, y: el.scrollTop, w: el.clientWidth, h: el.clientHeight }); }, [date]); // eslint-disable-line react-hooks/exhaustive-deps
  const raf = useRef(0);
  const onScroll = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(() => { const el = ref.current; if (el) setSc({ x: el.scrollLeft, y: el.scrollTop, w: el.clientWidth, h: el.clientHeight }); }); };
  const [a, b] = CalendarCore.visibleRange(rows, sc.y, sc.h, 4);
  const winA = (sc.x - RW) / HW * 60 - 60; const winB = (sc.x + sc.w) / HW * 60 + 60;
  const [drag, setDrag] = useState(null);
  const minOf = ms => (ms - d0) / 60000;
  const begin = (e, o) => {
    e.stopPropagation();
    if (!canEdit(o)) { setSelected(new Set([o.key])); setOpenOcc(o); return; }
    const x0 = e.clientX; const y0 = e.clientY; let moved = false; let st = null;
    const mv = ev => {
      if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 4) return; moved = true;
      const dm = Math.round(((ev.clientX - x0) / HW) * 60 / slotMinutes) * slotMinutes;
      const row = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-resource]');
      st = { s: o.startMs + dm * 60000, e: o.endMs + dm * 60000, res: row ? row.dataset.resource : String(o.resourceId) };
      setDrag({ occ: o, ...st });
    };
    const up = () => {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); setDrag(null);
      if (!moved) { setSelected(new Set([o.key])); setOpenOcc(o); onEventClick?.(o); return; }
      if (!st) return;
      const res = resources.find(r => String(r.id) === st.res);
      requestEdit(o, { ...patchTimes(o, st.s, st.e), resourceId: res ? res.id : o.resourceId }, S.moved, S.announceMove(o.title || S.untitled, `${res ? res.name + ', ' : ''}${fmt.time(st.s)}`));
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  };
  if (!resources.length) return <div className="mdcal-empty"><Ic n="meeting_room" /><b>{S.timeline}</b><span>resources=[{'{'}id, name, group{'}'}]</span></div>;
  return (
    <div className="mdcal-tl" ref={ref} onScroll={onScroll} style={{ '--hw': HW + 'px', '--rw': RW + 'px' }} role="grid" aria-label={`${S.timeline} — ${fmt.full(date)}`}>
      <div className="mdcal-tlh" style={{ width: RW + 24 * HW }} role="row">
        <div className="corner" role="columnheader">{S.resource} · {resources.length}</div>
        {Array.from({ length: 24 }, (_, h) => <div key={h} className="h" role="columnheader">{fmt.hour(h)}</div>)}
      </div>
      <div style={{ height: rows.total, width: RW + 24 * HW, position: 'relative' }}>
        {rows.slice(a, b).map(row => {
          if (row.type === 'group') return <div key={'g' + row.name} className="mdcal-tlg" style={{ top: row.top, width: RW + 24 * HW }} role="row"><span style={{ position: 'sticky', left: 16 }}>{row.name}</span></div>;
          const r = row.r; const list = byRes.get(String(r.id)) || []; const L = Math.max(1, list.lanes || 1);
          return (
            <div key={r.id} className="mdcal-tlr" style={{ top: row.top, height: row.height }} role="row" data-resource={r.id}>
              <div className="name" role="rowheader" style={{ height: row.height }}>{r.name}{r.capacity ? <small>{r.capacity}</small> : null}</div>
              <div className="track" style={{ width: 24 * HW, height: row.height }} onDoubleClick={e => { if (readOnly || e.target !== e.currentTarget) return; const rr = e.currentTarget.getBoundingClientRect(); const m = Math.floor(((e.clientX - rr.left) / HW) * 60 / slotMinutes) * slotMinutes; const s = d0 + m * 60000; setQuick({ startMs: s, endMs: s + 3600000, allDay: false, resourceId: r.id, x: e.clientX, y: e.clientY }); }}>
                {list.filter(o => minOf(o.endMs) > winA && minOf(o.startMs) < winB).map(o => {
                  const moving = drag && drag.occ.key === o.key;
                  const left = Math.max(0, minOf(o.startMs)) / 60 * HW; const right = Math.min(1440, minOf(o.endMs)) / 60 * HW;
                  const h = (row.height - 8) / L;
                  return <div key={o.key} data-evkey={o.key} tabIndex={0} role="button" aria-label={ariaFor(o, fmt, S, calMap[o.calendarId]?.name, locale, h >= 30 ? [titleOf(o, S), `${fmt.time(o.startMs)} – ${fmt.time(o.endMs)}`] : [titleOf(o, S)])} className={['mdcal-ev', h < 30 ? 'short' : '', o.status || '', selected.has(o.key) ? 'sel' : '', moving ? 'dragging' : '', o.endMs <= nowMs ? 'past' : ''].join(' ')}
                    style={{ ...evStyle(o), left: left + 1, width: Math.max(right - left - 2, 6), top: 4 + o._lane * h, height: h - 2 }} onPointerDown={e => begin(e, o)} onFocus={() => setSelected(new Set([o.key]))}>
                    <span className="t" style={{ WebkitLineClamp: 1 }}>{o.busyOnly ? S.busy : o.title || S.untitled}{h >= 30 ? ' ' : null}</span>{h >= 30 && <span className="m">{fmt.time(o.startMs)} – {fmt.time(o.endMs)}</span>}
                  </div>;
                })}
                {drag && String(drag.res) === String(r.id) && <div className="mdcal-ev ghost" style={{ ...evStyle(drag.occ), left: minOf(drag.s) / 60 * HW, width: (drag.e - drag.s) / 3600000 * HW, top: 4, height: row.height - 10 }}><span className="mdcal-tip">{fmt.time(drag.s)} – {fmt.time(drag.e)}</span><span className="t">{drag.occ.title}</span></div>}
              </div>
            </div>);
        })}
        {date === today && <div className="mdcal-now" style={{ left: RW + CalendarCore.minutesIntoDay(nowMs, tz) / 60 * HW, top: 0, bottom: 0, width: 2, height: 'auto', right: 'auto' }} />}
      </div>
    </div>
  );
}

/* ── sidebar ────────────────────────────────────────────────────────────── */
function Sidebar({ S, fmt, tz, today, nowMs, P, date, setDate, viewKeys, calendars, hidden, setHidden, visible, findNextFree, ws, setOpenOcc, setSelected, colorsFor, locale }) {
  const [mini, setMini] = useState(date.slice(0, 7) + '-01');
  useEffect(() => { setMini(date.slice(0, 7) + '-01'); }, [date.slice(0, 7)]); // eslint-disable-line react-hooks/exhaustive-deps
  const cells = CalendarCore.viewDays('month', mini, { weekStart: ws });
  const mIdx = useMemo(() => CalendarCore.rangeIndex(P, CalendarCore.dayStart(cells[0], tz), CalendarCore.dayStart(CalendarCore.addDays(cells[41], 1), tz), tz), [P, cells[0], tz]); // eslint-disable-line react-hooks/exhaustive-deps
  const todayIdx = useMemo(() => CalendarCore.rangeIndex(P, CalendarCore.dayStart(today, tz), CalendarCore.dayStart(CalendarCore.addDays(today, 2), tz), tz), [P, today, tz]);
  const todays = (todayIdx.byDay.get(today) || []).filter(visible);
  const timed = todays.filter(o => !o.allDay && o.status !== 'cancelled');
  let busy = 0; let end = 0;
  for (const o of timed.slice().sort((a, b) => a.startMs - b.startMs)) { const s = Math.max(o.startMs, end); if (o.endMs > s) busy += o.endMs - s; end = Math.max(end, o.endMs); }
  const upcoming = todayIdx.all.filter(o => visible(o) && !o.allDay && o.endMs > nowMs && o.status !== 'cancelled').sort((a, b) => a.startMs - b.startMs)[0];
  const mins = upcoming ? Math.round((upcoming.startMs - nowMs) / 60000) : 0;
  const counts = useMemo(() => { const m = {}; for (const o of mIdx.all) m[o.calendarId] = (m[o.calendarId] || 0) + 1; return m; }, [mIdx]);
  const names = fmt.wdNames(ws);
  const inView = new Set(viewKeys);
  return (
    <aside className="mdcal-side" aria-label={S.calendars}>
      <section className="mdcal-summary" aria-label={S.today}>
        <span className="meta">{fmt.full(today)}</span>
        <span className="hero">{todays.length ? S.events(todays.length) : S.freeDay}</span>
        {busy > 0 && <span className="meta">{S.busyTotal(durationText(busy, locale))}</span>}
        {upcoming && <button className="mdcal-btn tonal" style={{ justifyContent: 'flex-start', height: 'auto', minHeight: 40, padding: '6px 12px', textAlign: 'start', whiteSpace: 'normal' }} onClick={() => { setDate(upcoming.startKey); setSelected(new Set([upcoming.key])); setOpenOcc(upcoming); }}>
          <Ic n={upcoming.startMs <= nowMs ? 'radio_button_checked' : 'schedule'} />
          <span><b>{upcoming.startMs <= nowMs ? S.happening : `${S.nextUp} ${S.startsIn(mins)}`}</b><br />{upcoming.busyOnly ? S.busy : upcoming.title || S.untitled}</span>
        </button>}
        {upcoming && upcoming.conferenceUrl && upcoming.startMs - nowMs <= 5 * 60000 && <a className="mdcal-btn filled" href={upcoming.conferenceUrl} target="_blank" rel="noopener noreferrer"><Ic n="videocam" />{S.join}</a>}
        <button className="mdcal-btn" style={{ justifyContent: 'flex-start', paddingInline: 8 }} onClick={findNextFree}><Ic n="event_available" />{S.nextFree}</button>
      </section>
      <section aria-label={fmt.monthYear(mini)}>
        <div className="mdcal-minihead"><span>{fmt.monthYear(mini)}</span><span>
          <button className="mdcal-btn icon" onClick={() => setMini(CalendarCore.addMonths(mini, -1))} aria-label={S.prev}><Ic n="chevron_left" /></button>
          <button className="mdcal-btn icon" onClick={() => setMini(CalendarCore.addMonths(mini, 1))} aria-label={S.next}><Ic n="chevron_right" /></button></span></div>
        <div className="mdcal-mini">
          {names.map(n => <span className="wd" key={n} aria-hidden="true">{n.slice(0, 1).toUpperCase()}</span>)}
          {cells.map(k => {
            const has = (mIdx.byDay.get(k) || []).some(visible);
            return <button key={k} className={[k.slice(0, 7) !== mini.slice(0, 7) ? 'out' : '', inView.has(k) ? 'inrange' : '', k === today ? 'today' : ''].join(' ')} onClick={() => setDate(k)} aria-label={fmt.full(k)} aria-current={k === today ? 'date' : undefined} aria-pressed={k === date}>{fmt.dnum(k)}{has && <span className="dot" />}</button>;
          })}
        </div>
      </section>
      {calendars.length > 0 && <section className="mdcal-cals" aria-label={S.calendars}>
        <h3>{S.calendars}</h3>
        {calendars.map(c => { const col = /^#/.test(c.color) ? colorsFor({ color: c.color }).accent : `var(--c-${c.color})`; const on = /^#/.test(c.color) ? (CalendarCore.contrast(col, '#000000') > CalendarCore.contrast(col, '#ffffff') ? '#000' : '#fff') : `var(--c-on${c.color[0].toUpperCase()}${c.color.slice(1)})`; return (
          <label key={c.id} style={{ '--cal-c': col, '--cal-on': on }}>
            <input type="checkbox" checked={!hidden.has(c.id)} onChange={() => setHidden(h => { const n = new Set(h); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n; })} />
            <span>{c.name}</span><span className="n">{counts[c.id] || ''}</span>
          </label>); })}
      </section>}
    </aside>
  );
}

/* ── details ────────────────────────────────────────────────────────────── */
function Details({ S, fmt, tz, locale, nowMs, occ, panel, calMap, onClose, onEdit, onDelete, onDuplicate, canEdit, evStyle, idx }) {
  const o = idx.all.find(x => x.key === occ.key) || occ;
  const cal = calMap[o.calendarId];
  const conflicts = o.allDay ? [] : (idx.byDay.get(o.startKey) || []).filter(x => x.key !== o.key && !x.allDay && x.status !== 'cancelled' && x.startMs < o.endMs && x.endMs > o.startMs);
  const mins = Math.round((o.startMs - nowMs) / 60000);
  const live = nowMs >= o.startMs && nowMs < o.endMs;
  const closeRef = useRef(null);
  useEffect(() => { const prev = document.activeElement; closeRef.current?.focus(); return () => { if (prev && prev.focus && document.contains(prev)) prev.focus(); }; }, [occ.key]);
  const hidden = o.busyOnly;
  const desc = String(o.description || '');
  return (
    <section className={panel ? 'mdcal-panel' : ''} role={panel ? 'complementary' : undefined} aria-label={hidden ? S.busy : o.title || S.untitled} style={evStyle(o)}>
      <div className="mdcal-ph">
        <span className="mdcal-sp" />
        {canEdit(o) && <button className="mdcal-btn icon" onClick={onEdit} aria-label={S.edit} title={S.edit}><Ic n="edit" /></button>}
        {canEdit(o) && <button className="mdcal-btn icon" onClick={onDuplicate} aria-label={S.duplicate} title={`${S.duplicate} (Alt+arrastar)`}><Ic n="content_copy" /></button>}
        {canEdit(o) && <button className="mdcal-btn icon" onClick={onDelete} aria-label={S.delete} title={`${S.delete} (Delete)`}><Ic n="delete" /></button>}
        <button className="mdcal-btn icon" onClick={() => CalendarCore && exportOne(o, tz)} aria-label={S.export} title={S.export}><Ic n="ios_share" /></button>
        <button ref={closeRef} className="mdcal-btn icon" onClick={onClose} aria-label={S.close} title={`${S.close} (Esc)`}><Ic n="close" /></button>
      </div>
      <div className="mdcal-pb">
        <div className="mdcal-row"><span className="mdcal-sw" /><div><h2 style={{ textDecoration: o.status === 'cancelled' ? 'line-through' : undefined }}>{hidden ? S.busy : o.title || S.untitled}</h2>
          <div className="sub" style={{ marginTop: 4 }}>{whenText(o, fmt, S, locale)}{!o.allDay && ` · ${durationText(o.endMs - o.startMs, locale)}`}</div>
          {(o.rrule || o.recurringId) && <div className="sub">{CalendarCore.describeRRule((o.rrule || ''), locale) || S.recurring}</div>}
          {o.timeZone && o.timeZone !== tz && <div className="sub">{o.timeZone}: {new Intl.DateTimeFormat(locale, { timeZone: o.timeZone, hour: 'numeric', minute: '2-digit' }).format(o.startMs)}</div>}
        </div></div>
        <div className="mdcal-chipline">
          {live ? <span className="mdcal-chip ok"><Ic n="radio_button_checked" />{S.happening}</span> : mins > 0 && mins < 24 * 60 ? <span className="mdcal-chip"><Ic n="timer" />{S.startsIn(mins)}</span> : null}
          {o.status && o.status !== 'confirmed' && <span className="mdcal-chip"><Ic n={o.status === 'tentative' ? 'help' : 'event_busy'} />{S[o.status]}</span>}
          {o.editable === false && <span className="mdcal-chip"><Ic n="lock" />{S.readOnly}</span>}
          {conflicts.length > 0 && <span className="mdcal-chip warn" title={conflicts.map(c => c.title).join(', ')}><Ic n="warning" />{S.conflict} {conflicts.length === 1 ? conflicts[0].title : conflicts.length}</span>}
        </div>
        {o.conferenceUrl && !hidden && <div className="mdcal-row"><Ic n="videocam" /><div><a className={'mdcal-btn ' + (mins <= 5 && nowMs < o.endMs ? 'filled' : 'tonal')} href={o.conferenceUrl} target="_blank" rel="noopener noreferrer">{S.join}</a><div className="sub" style={{ marginTop: 4, wordBreak: 'break-all' }}>{o.conferenceUrl}</div></div></div>}
        {o.location && !hidden && <div className="mdcal-row"><Ic n="location_on" /><div>{o.location}<div className="sub"><a href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(o.location)} target="_blank" rel="noopener noreferrer">Maps</a></div></div></div>}
        {o.attendees && o.attendees.length > 0 && !hidden && <div className="mdcal-row"><Ic n="group" /><div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}><span>{S.attendees(o.attendees.length)}</span>
          {o.attendees.map((a, i) => <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Ic n={a.status === 'accepted' ? 'check_circle' : a.status === 'declined' ? 'cancel' : 'help'} style={{ fontSize: 16, color: a.status === 'declined' ? 'var(--c-error)' : 'var(--c-onSurfaceVariant)' }} label={a.status || 'needsAction'} />{a.name || a.email}</span>)}</div></div>}
        {cal && <div className="mdcal-row"><Ic n="calendar_month" /><span>{cal.name}</span></div>}
        {o.visibility === 'private' && <div className="mdcal-row"><Ic n="lock" /><span>{S.private}</span></div>}
        {desc && !hidden && <div className="mdcal-row"><Ic n="notes" /><div style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{linkify(desc)}</div></div>}
      </div>
    </section>
  );
}
function linkify(text) {
  const parts = String(text).split(/(https?:\/\/[^\s<>"']+)/g);
  return parts.map((p, i) => (i % 2 ? <a key={i} href={p} target="_blank" rel="noopener noreferrer">{p}</a> : p));
}
function exportOne(o, tz) { exportICS([o], tz, o.title || 'evento'); }

/* ── editor ─────────────────────────────────────────────────────────────── */
function draftFrom(o, tz, defaults) {
  const z = ms => CalendarCore.zoned(ms, tz);
  const hm = ms => { const p = z(ms); return `${CalendarCore.pad(p.h)}:${CalendarCore.pad(p.mi)}`; };
  const n = CalendarCore.normalize({ id: 'd', ...o }, tz);
  return {
    title: o.title || '', allDay: n.allDay, startDate: n.startKey, startTime: n.allDay ? '09:00' : hm(n.startMs), endDate: n.allDay ? CalendarCore.addDays(n.endKey, -1) : CalendarCore.keyOf(n.endMs, tz), endTime: n.allDay ? '10:00' : hm(n.endMs),
    timeZone: o.timeZone || '', rrule: (typeof o.rrule === 'string' ? o.rrule.replace(/^RRULE:/i, '') : '') || '', calendarId: o.calendarId ?? defaults.calendarId ?? '', location: o.location || '', conferenceUrl: o.conferenceUrl || '',
    guests: (o.attendees || []).map(a => a.email || a.name).join(', '), status: o.status || 'confirmed', visibility: o.visibility || 'public', description: o.description || '', resourceId: o.resourceId,
  };
}
function Editor({ S, tz, locale, editing, calendars, onCancel, onSave, panel, fmt }) {
  const occ = editing.occ;
  const [d, setD] = useState(() => draftFrom(occ ? CalendarCore.rawOf(occ) : (editing.draft || {}), tz, { calendarId: calendars[0]?.id }));
  const set = (k, v) => setD(x => ({ ...x, [k]: v }));
  const ezone = d.timeZone || tz;
  const toMsAt = (k, t) => { const [h, m] = (t || '00:00').split(':').map(Number); const [y, mo, dd] = CalendarCore.parseKey(k); return CalendarCore.fromZoned(y, mo, dd, h, m, ezone); };
  const s = d.allDay ? CalendarCore.dayStart(d.startDate, tz) : toMsAt(d.startDate, d.startTime);
  const e = d.allDay ? CalendarCore.dayStart(CalendarCore.addDays(d.endDate, 1), tz) : toMsAt(d.endDate, d.endTime);
  const bad = !(e > s);
  const wdIdx = CalendarCore.weekday(d.startDate);
  const dayNum = +d.startDate.slice(8);
  const nth = Math.ceil(dayNum / 7);
  const WDc = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const presets = [['', S.repeatNone], ['FREQ=DAILY', S.repeatDaily], ['FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', S.repeatWeekdays], [`FREQ=WEEKLY;BYDAY=${WDc[wdIdx]}`, S.repeatWeekly(fmt.wdLong(d.startDate))],
    [`FREQ=MONTHLY;BYMONTHDAY=${dayNum}`, S.repeatMonthly(dayNum)], [`FREQ=MONTHLY;BYDAY=${nth}${WDc[wdIdx]}`, S.repeatMonthlyNth(nth, fmt.wdLong(d.startDate))],
    ['FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', S.repeatLastWeekday], ['FREQ=YEARLY', S.repeatYearly]];
  const isPreset = presets.some(p => p[0] === d.rrule);
  const [custom, setCustom] = useState(!isPreset);
  const zones = useMemo(() => { try { return Intl.supportedValuesOf('timeZone'); } catch (er) { return [tz, 'UTC', 'America/Sao_Paulo', 'America/New_York', 'Europe/Lisbon', 'Europe/London', 'Asia/Tokyo']; } }, [tz]);
  const titleRef = useRef(null);
  useEffect(() => { titleRef.current?.focus(); }, []);
  const save = ev => {
    ev.preventDefault();
    if (bad) return;
    const raw = {
      title: d.title.trim() || S.untitled, allDay: d.allDay, calendarId: d.calendarId === '' ? undefined : (calendars.find(c => String(c.id) === String(d.calendarId))?.id ?? d.calendarId),
      location: d.location || undefined, conferenceUrl: d.conferenceUrl || undefined, status: d.status, visibility: d.visibility, description: d.description || undefined,
      attendees: d.guests ? d.guests.split(',').map(x => x.trim()).filter(Boolean).map(x => (/@/.test(x) ? { email: x, name: x.split('@')[0] } : { name: x })) : undefined,
      rrule: d.rrule || undefined, timeZone: d.timeZone || undefined, resourceId: d.resourceId,
      ...(d.allDay ? { start: d.startDate, end: CalendarCore.addDays(d.endDate, 1) } : { start: new Date(s).toISOString(), end: new Date(e).toISOString() }),
    };
    if (!occ) { onSave(null, null, raw); return; }
    const before = CalendarCore.rawOf(occ);
    const patch = {};
    for (const k of Object.keys(raw)) if (JSON.stringify(raw[k]) !== JSON.stringify(before[k])) patch[k] = raw[k];
    if (!Object.keys(patch).length) { onCancel(); return; }
    if (occ.recurringId != null) delete patch.rrule;
    onSave(occ, patch, raw);
  };
  return (
    <section className={panel ? 'mdcal-panel' : ''} role={panel ? 'complementary' : undefined} aria-label={occ ? S.edit : S.newEvent}>
      <div className="mdcal-ph"><b style={{ font: 'var(--ts-titleLarge)' }}>{occ ? S.edit : S.newEvent}</b><span className="mdcal-sp" /><button className="mdcal-btn icon" onClick={onCancel} aria-label={S.close}><Ic n="close" /></button></div>
      <form className="mdcal-pb mdcal-form" onSubmit={save} noValidate>
        <label>{S.title}<input ref={titleRef} value={d.title} onChange={x => set('title', x.target.value)} placeholder={S.untitled} /></label>
        <label className="inline"><input type="checkbox" checked={d.allDay} onChange={x => set('allDay', x.target.checked)} />{S.allDay}</label>
        <div className="two">
          <label>{S.start}<input type="date" value={d.startDate} onChange={x => { const v = x.target.value; if (!v) return; const shift = CalendarCore.diffDays(d.startDate, v); setD(o => ({ ...o, startDate: v, endDate: CalendarCore.addDays(o.endDate, shift) })); }} /></label>
          {!d.allDay && <label>&nbsp;<input type="time" step={300} value={d.startTime} aria-label={`${S.start} — hora`} onChange={x => { const v = x.target.value; if (!v) return; const dur = e - s; setD(o => { const ns = toMsAt(o.startDate, v); const ne = ns + dur; const z = CalendarCore.zoned(ne, ezone); return { ...o, startTime: v, endDate: CalendarCore.keyFromParts(z.y, z.m, z.d), endTime: `${CalendarCore.pad(z.h)}:${CalendarCore.pad(z.mi)}` }; }); }} /></label>}
          <label>{S.end}<input type="date" value={d.endDate} min={d.startDate} aria-invalid={bad || undefined} onChange={x => x.target.value && set('endDate', x.target.value)} /></label>
          {!d.allDay && <label>&nbsp;<input type="time" step={300} value={d.endTime} aria-label={`${S.end} — hora`} aria-invalid={bad || undefined} aria-describedby={bad ? 'mdcal-err' : undefined} onChange={x => x.target.value && set('endTime', x.target.value)} /></label>}
        </div>
        {bad && <span className="err" id="mdcal-err" role="alert">{S.endBeforeStart}</span>}
        {!d.allDay && <label>{S.timeZone}<input list="mdcal-zones" value={d.timeZone} placeholder={tz} onChange={x => set('timeZone', x.target.value)} /><datalist id="mdcal-zones">{zones.map(z => <option key={z} value={z} />)}</datalist></label>}
        <label>{S.repeat}<select value={custom ? '__custom' : d.rrule} onChange={x => { if (x.target.value === '__custom') { setCustom(true); } else { setCustom(false); set('rrule', x.target.value); } }}>{presets.map(([v, l]) => <option key={l} value={v}>{l}</option>)}<option value="__custom">{S.repeatCustom}</option></select></label>
        {custom && <label>RRULE<input value={d.rrule} onChange={x => set('rrule', x.target.value.toUpperCase())} placeholder="FREQ=WEEKLY;BYDAY=MO,WE;COUNT=10" /><span>{CalendarCore.describeRRule(d.rrule, locale)}</span></label>}
        {calendars.length > 0 && <label>{S.calendar}<select value={String(d.calendarId)} onChange={x => set('calendarId', x.target.value)}>{calendars.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}</select></label>}
        <label>{S.location}<input value={d.location} onChange={x => set('location', x.target.value)} /></label>
        <label>{S.conference}<input type="url" value={d.conferenceUrl} onChange={x => set('conferenceUrl', x.target.value)} placeholder="https://" /></label>
        <label>{S.guests}<input value={d.guests} onChange={x => set('guests', x.target.value)} /></label>
        <div className="two">
          <label>{S.status}<select value={d.status} onChange={x => set('status', x.target.value)}><option value="confirmed">{S.confirmed}</option><option value="tentative">{S.tentative}</option><option value="cancelled">{S.cancelled}</option></select></label>
          <label>{S.visibility}<select value={d.visibility} onChange={x => set('visibility', x.target.value)}><option value="public">{S.public}</option><option value="private">{S.private}</option></select></label>
        </div>
        <label>{S.description}<textarea rows={4} value={d.description} onChange={x => set('description', x.target.value)} /></label>
        <div className="mdcal-actions"><button type="button" className="mdcal-btn" onClick={onCancel}>{S.cancel}</button><button className="mdcal-btn filled" disabled={bad}>{S.save}</button></div>
      </form>
    </section>
  );
}

/* heat-map colours are role mixes, set once per theme on the root (see vars) */
function heatVars(colors) {
  const v = {};
  const surf = colors.surface || '#fef7ff'; const prim = colors.primary || '#6750a4';
  [0, 0.16, 0.34, 0.58, 0.85].forEach((t, i) => {
    const bg = i === 0 ? surf : CalendarCore.mix(surf, prim, t);
    const on = [colors.onSurface || '#1d1b20', colors.onPrimary || '#ffffff', '#000000', '#ffffff'].find(c => CalendarCore.contrast(bg, c) >= 4.5) || '#000000';
    v['--heat-' + i] = i === 0 ? 'transparent' : bg; v['--heatf-' + i] = on;
  });
  return v;
}
