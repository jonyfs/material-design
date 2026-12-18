/**
 * Calendar (React Native) — unit tests.
 *
 * Runner: Vitest, in a React Native app that has `react-native-web` and `react-dom` (the DS has no native
 * test runner of its own, and `node --test` cannot compile the `.tsx`). Two paths:
 *
 *   · STATIC — react-native-web to HTML with `react-dom/server`: what is asserted is what the browser
 *     receives (labels, order, ARIA), not the component's source.
 *   · MOUNTED — the component function driven by a small hook runtime (below), with no DOM: a test takes a
 *     handler out of the tree (the view picker's `onChange`, the grid's `openEvent`), calls it, and reads the
 *     next tree. That is how view switching, selection and edits are proved without a browser.
 *
 * It runs in an APP, not in the design project: `rn.jsx` must be the one-line `export * from 'react-native'`
 * (the DS's DOM-shim seam renders differently), and the assertions read react-native-web's inline styles.
 *
 * Every test pins `now` and `timeZone`, so nothing depends on the machine's clock or zone.
 * Saturday 14 November 2026, 12:00 in São Paulo.
 */
import {describe, it, expect, vi, afterEach} from 'vitest';

/* ── a hook runtime for the MOUNTED path ─────────────────────────────────────────────────────────
   Routes React's hooks to whichever component is being mounted, and to real React otherwise, so the
   STATIC path in this same file is untouched. */
const H = vi.hoisted(() => ({current: null}));
vi.mock('react', async (orig) => {
  const actual = await orig();
  const base = actual.default ?? actual;
  const routed = {};
  for (const name of ['useState', 'useRef', 'useMemo', 'useCallback', 'useEffect', 'useLayoutEffect', 'useContext']) {
    routed[name] = (...a) => (H.current ? H.current[name](...a) : base[name](...a));
  }
  const mod = {...base, ...routed};
  return {...mod, default: mod};
});
vi.mock('react-native', () => vi.importActual('react-native-web'));

const React = (await import('react')).default;
const {renderToStaticMarkup} = await vi.importActual('react-dom/server');
const RNW = await import('react-native');
const {Calendar} = await import('./Calendar.tsx');
const {ThemeContext, FALLBACK_THEME} = await import('../../theme/ThemeContext.jsx');
const {palette} = await import('../../theme/tokens.js');

function mount(Component, props) {
  const slots = []; const effects = []; let cursor = 0; let ec = 0; let dirty = false; let looping = false;
  const same = (a, b) => !!a && !!b && a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
  const rt = {
    tree: null, props,
    useState(init) {
      const i = cursor++;
      if (!(i in slots)) slots[i] = typeof init === 'function' ? init() : init;
      return [slots[i], (v) => { const n = typeof v === 'function' ? v(slots[i]) : v; if (Object.is(n, slots[i])) return; slots[i] = n; dirty = true; if (!looping) settle(); }];
    },
    useRef(init) { const i = cursor++; if (!(i in slots)) slots[i] = {current: init}; return slots[i]; },
    useMemo(make, deps) { const i = cursor++; const h = slots[i]; if (h && same(h.deps, deps)) return h.value; const value = make(); slots[i] = {deps, value}; return value; },
    useCallback(fn, deps) { return rt.useMemo(() => fn, deps); },
    useEffect(run, deps) { const i = ec++; const h = effects[i]; if (h && same(h.deps, deps)) return; effects[i] = {deps, run, cleanup: h?.cleanup, ran: false}; },
    useLayoutEffect(run, deps) { rt.useEffect(run, deps); },
    useContext(ctx) { return ctx._currentValue; },
  };
  function once() {
    cursor = 0; ec = 0;
    H.current = rt;
    try { rt.tree = Component(rt.props); } finally { H.current = null; }
    for (const e of effects) {
      if (e.ran) continue;
      e.ran = true;
      if (typeof e.cleanup === 'function') e.cleanup();
      H.current = rt;
      try { e.cleanup = e.run(); } finally { H.current = null; }
    }
  }
  function settle() {
    looping = true;
    try { let g = 0; do { dirty = false; once(); if (++g > 50) throw new Error('render loop'); } while (dirty); } finally { looping = false; }
  }
  settle();
  return {
    get tree() { return rt.tree; },
    rerender(p) { rt.props = p; settle(); },
    async act(fn) { await fn(); for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0)); },
  };
}
const kids = (node) => {
  const out = [];
  const take = (v) => { if (Array.isArray(v)) v.forEach(take); else if (v && typeof v === 'object' && '$$typeof' in v && v.props) out.push(v); };
  for (const v of Object.values(node.props)) take(v);
  return out;
};
function all(tree, pred) {
  const out = [];
  const visit = (n) => { if (Array.isArray(n)) return n.forEach(visit); if (!n || typeof n !== 'object' || !('$$typeof' in n)) return; if (pred(n)) out.push(n); kids(n).forEach(visit); };
  visit(tree);
  return out;
}
const named = (name) => (e) => typeof e.type === 'function' && e.type.name === name;
const one = (tree, name) => { const hits = all(tree, named(name)); expect(hits, name).toHaveLength(1); return hits[0]; };

/* ── fixtures ─────────────────────────────────────────────────────────────────────────────────── */
const TZ = 'America/Sao_Paulo';
const NOW = Date.parse('2026-11-14T15:00:00Z'); // 12:00 in São Paulo
const base = {timeZone: TZ, now: NOW, defaultDate: '2026-11-14', reducedMotion: true, locale: 'pt-BR'};
const EVENTS = [
  {id: 'cut', title: 'Corte', start: '2026-11-14T13:00:00Z', end: '2026-11-14T14:00:00Z', calendarId: 'work', location: 'Centro', resourceId: 'c1'},
  {id: 'beard', title: 'Barba', start: '2026-11-12T17:00:00Z', end: '2026-11-12T17:30:00Z', calendarId: 'work', status: 'tentative'},
  {id: 'off', title: 'Folga', start: '2026-11-16', end: '2026-11-18', calendarId: 'me'},
  {id: 'team', title: 'Reunião', start: '2026-11-02T12:00:00Z', end: '2026-11-02T13:00:00Z', rrule: 'FREQ=WEEKLY;COUNT=6', calendarId: 'work'},
];
const CALS = [{id: 'work', name: 'Trabalho', color: 'primary'}, {id: 'me', name: 'Pessoal', color: 'tertiary'}];
const html = (props) => renderToStaticMarkup(React.createElement(Calendar, {...base, ...props}));
const labels = (markup) => [...markup.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1].replace(/&#x27;/g, "'").replace(/&amp;/g, '&'));
const text = (markup) => markup.replace(/<[^>]+>/g, '|').split('|').map((s) => s.trim()).filter(Boolean);
const dayCells = (markup) => labels(markup).filter((l) => /, (\d+ eventos?|\d+ events?)( ,|,|$)/.test(l) && /\d{4}/.test(l));
const heads = (markup) => labels(markup).filter((l) => /^(Abrir|Open) /.test(l));

afterEach(() => vi.restoreAllMocks());

/* ── month grid ───────────────────────────────────────────────────────────────────────────────── */
describe('month grid', () => {
  it('draws 42 days from the week start, the weekday row in the same order, today marked', () => {
    const m = html({view: 'month', weekStart: 0, events: EVENTS});
    const cells = dayCells(m);
    expect(cells).toHaveLength(42);
    expect(cells[0]).toMatch(/^Domingo, 1 de novembro de 2026, /);
    expect(cells[41]).toMatch(/^Sábado, 12 de dezembro de 2026, /);
    const words = text(m);
    const at = words.indexOf('dom');
    expect(words.slice(at, at + 7)).toEqual(['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']);
    expect(m).toMatch(/aria-current="date"[^>]*aria-label="Sábado, 14 de novembro de 2026|aria-label="Sábado, 14 de novembro de 2026[^"]*"[^>]*aria-current="date"/);
  });

  it('counts each day\'s events, recurring ones expanded, and draws the bars', () => {
    const cells = dayCells(html({view: 'month', weekStart: 0, events: EVENTS}));
    const of = (d) => cells.find((c) => c.startsWith(d));
    expect(of('Sábado, 14 de novembro')).toContain('1 evento');
    expect(of('Segunda-feira, 9 de novembro')).toContain('1 evento'); // the weekly series
    expect(of('Segunda-feira, 16 de novembro')).toContain('2 eventos'); // series + all-day "Folga"
    expect(of('Terça-feira, 17 de novembro')).toContain('1 evento'); // the second day of "Folga"
    expect(of('Segunda-feira, 14 de dezembro') ?? '').toBe(''); // outside the grid
  });

  it('names a Brazilian holiday on its day for pt-BR, and not when holidays is false', () => {
    expect(dayCells(html({view: 'month'})).find((c) => c.startsWith('Domingo, 15 de novembro'))).toMatch(/Proclamação da República/);
    expect(dayCells(html({view: 'month', holidays: false})).find((c) => c.startsWith('Domingo, 15 de novembro'))).not.toMatch(/Proclamação/);
  });
});

/* ── firstDayOfWeek / weekStart ───────────────────────────────────────────────────────────────── */
describe('week start', () => {
  it('weekStart 1 starts the grid on Monday', () => {
    expect(dayCells(html({view: 'month', weekStart: 1}))[0]).toMatch(/^Segunda-feira, 26 de outubro de 2026/);
  });
  it('firstDayOfWeek is the DatePicker-style alias, and weekStart wins when both are given', () => {
    expect(dayCells(html({view: 'month', firstDayOfWeek: 1}))[0]).toMatch(/^Segunda-feira, 26 de outubro/);
    expect(dayCells(html({view: 'month', firstDayOfWeek: 1, weekStart: 0}))[0]).toMatch(/^Domingo, 1 de novembro/);
  });
  it('the week view follows it too', () => {
    expect(heads(html({view: 'week', weekStart: 1}))[0]).toBe('Abrir Segunda-feira, 9 de novembro de 2026');
    expect(heads(html({view: 'week', weekStart: 0}))[0]).toBe('Abrir Domingo, 8 de novembro de 2026');
  });
});

/* ── locale ───────────────────────────────────────────────────────────────────────────────────── */
describe('locale', () => {
  it('the default locale is English; pt-BR is opt-in', () => {
    const d = text(html({view: 'month', locale: undefined, weekStart: 0}));
    expect(d).toContain('November 2026');
    expect(d).toContain('Today');
    const w = text(html({view: 'month'}));
    expect(w).toContain('Novembro de 2026');
    expect(w).toContain('Hoje');
  });
  it('en speaks English', () => {
    const m = html({view: 'month', locale: 'en', weekStart: 0});
    expect(text(m)).toContain('November 2026');
    expect(text(m)).toContain('Today');
    expect(dayCells(m)[0]).toBe('Sunday, November 1, 2026, 0 events');
    expect(m).not.toContain('Proclamação'); // holidays default to BR only for pt-BR
  });
  it('another locale formats dates natively and falls back to English UI words', () => {
    const w = text(html({view: 'month', locale: 'es', weekStart: 1}));
    expect(w).toContain('Noviembre de 2026');
    expect(w.slice(w.indexOf('lun'), w.indexOf('lun') + 7)).toEqual(['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']);
    expect(w).toContain('Today');
  });
  it('strings (and the labels alias) override any UI word, strings winning', () => {
    expect(text(html({labels: {today: 'Agora'}}))).toContain('Agora');
    expect(text(html({labels: {today: 'Agora'}, strings: {today: 'Já'}}))).toContain('Já');
  });
});

/* ── every view ───────────────────────────────────────────────────────────────────────────────── */
describe('views', () => {
  it('day, N days, week and work week draw that many columns', () => {
    expect(heads(html({view: 'day'}))).toEqual(['Abrir Sábado, 14 de novembro de 2026']);
    expect(heads(html({view: 'days'}))).toHaveLength(3);
    expect(heads(html({view: 'days', days: 4}))).toHaveLength(4);
    expect(heads(html({view: 'week'}))).toHaveLength(7);
    const ww = heads(html({view: 'workweek'}));
    expect(ww).toHaveLength(5);
    expect(ww[0]).toBe('Abrir Segunda-feira, 9 de novembro de 2026');
  });
  it('a time grid speaks each event title first, then its time, date, status and calendar', () => {
    const l = labels(html({view: 'week', events: EVENTS, calendars: CALS}));
    expect(l).toContain('Corte, 10:00 – 11:00, Sábado, 14 de novembro de 2026, Centro, Trabalho');
    expect(l).toContain('Barba, 14:00 – 14:30, Quinta-feira, 12 de novembro de 2026, Trabalho, Tentativo');
    expect(l).toContain('Reunião, 9:00 – 10:00, Segunda-feira, 9 de novembro de 2026, Trabalho, Recorrente');
  });
  it('year draws twelve months with a density label per day', () => {
    const l = labels(html({view: 'year', events: EVENTS}));
    expect(l.filter((x) => /^[A-Z][a-zç]+ de 2026$/.test(x))).toHaveLength(12);
    expect(l).toContain('Sábado, 14 de novembro de 2026, 1 evento');
  });
  it('list groups by day around the date', () => {
    const w = text(html({view: 'list', events: EVENTS}));
    expect(w).toContain('Hoje · Sábado, 14 de novembro de 2026');
    expect(w).toContain('Corte');
  });
  it('timeline draws the resources and places an event on its row; without resources it is not offered', () => {
    const resources = [{id: 'c1', name: 'Cadeira 1', group: 'Salão'}, {id: 'c2', name: 'Cadeira 2', group: 'Salão'}];
    const m = html({view: 'timeline', events: EVENTS, resources});
    expect(text(m)).toEqual(expect.arrayContaining(['Salão', 'Cadeira 1', 'Cadeira 2']));
    expect(labels(m).some((l) => l.startsWith('Corte, ') && l.endsWith('Recurso Cadeira 1'))).toBe(true);
    expect(labels(html({})).filter((l) => l === 'Recursos')).toHaveLength(0);
    expect(labels(html({resources})).filter((l) => l === 'Recursos')).toHaveLength(1);
  });
  it('the view picker marks the current view as the checked radio', () => {
    const m = html({view: 'month'});
    expect(m).toMatch(/role="radio"[^>]*aria-checked="true"[^>]*aria-label="Mês"|aria-checked="true"[^>]*aria-label="Mês"|aria-label="Mês"[^>]*aria-checked="true"/);
    expect((m.match(/aria-checked="true"/g) || []).length).toBe(1);
  });
  it('a compact width turns the week into three days, as the web does', () => {
    vi.spyOn(RNW.Dimensions, 'get').mockReturnValue({width: 390, height: 844, scale: 1, fontScale: 1});
    expect(heads(html({view: 'week'}))).toHaveLength(3);
  });
});

/* ── theme ────────────────────────────────────────────────────────────────────────────────────── */
describe('theme', () => {
  const rgb = (hex) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},1.00)`;
  /* The opening tag of the element whose accessible name starts with `name`: its inline style is the paint. */
  const tagOf = (markup, name) => { const at = markup.indexOf(`aria-label="${name}`); expect(at, name).toBeGreaterThan(-1); return markup.slice(markup.lastIndexOf('<', at), markup.indexOf('>', at)); };
  /* Monday 16 November, 08:00: both events below are still ahead, so neither takes the faded "past" fill. */
  const ahead = {...base, now: Date.parse('2026-11-16T11:00:00Z'), defaultDate: '2026-11-16', view: 'week', fab: false};
  const NEXT = [...EVENTS, {id: 'next', title: 'Próximo corte', start: '2026-11-17T13:00:00Z', end: '2026-11-17T14:00:00Z', calendarId: 'work'}];
  const render = (theme, extra = {calendars: CALS}) => renderToStaticMarkup(React.createElement(ThemeContext.Provider, {value: theme},
    React.createElement(Calendar, {...ahead, events: NEXT, ...extra})));
  it.each([['light', palette.light], ['dark', palette.dark]])('%s: an event takes its calendar role container, today a primary circle', (mode, c) => {
    const m = render({...FALLBACK_THEME, colors: c, mode});
    expect(tagOf(m, 'Próximo corte,')).toContain(`background-color:${rgb(c.primaryContainer)}`); // calendar "work" = primary
    expect(tagOf(m, 'Próximo corte,')).toContain(`border-left-color:${rgb(c.primary)}`); // the accent stripe
    expect(tagOf(m, 'Folga,')).toContain(`background-color:${rgb(c.tertiaryContainer)}`); // calendar "me" = tertiary
    expect(m).toContain(`background-color:${rgb(c.primary)}`); // the today circle
    expect(m).toContain(`background-color:${rgb(c.surface)}`); // the root
  });
  it('a calendar without a colour takes a role, never a literal palette', () => {
    const m = render({...FALLBACK_THEME}, {}); // no `calendars`: derived from the events, in order of appearance
    expect(tagOf(m, 'Próximo corte,')).toContain(`background-color:${rgb(palette.light.primaryContainer)}`);
    expect(tagOf(m, 'Folga,')).toContain(`background-color:${rgb(palette.light.tertiaryContainer)}`);
  });
});

/* ── mounted: view switching, navigation, selection, edits ────────────────────────────────────── */
describe('mounted', () => {
  it('switching view: uncontrolled changes the view and reports it; controlled only reports it', () => {
    const onViewChange = vi.fn();
    const m = mount(Calendar, {...base, defaultView: 'week', onViewChange});
    expect(all(m.tree, named('TimeGrid'))).toHaveLength(1);
    one(m.tree, 'ViewPicker').props.onChange('month');
    expect(onViewChange).toHaveBeenCalledWith('month');
    expect(all(m.tree, named('MonthView'))).toHaveLength(1);

    const c = mount(Calendar, {...base, view: 'week', onViewChange});
    one(c.tree, 'ViewPicker').props.onChange('year');
    expect(onViewChange).toHaveBeenLastCalledWith('year');
    expect(all(c.tree, named('TimeGrid'))).toHaveLength(1);
    c.rerender({...base, view: 'year', onViewChange});
    expect(all(c.tree, named('YearView'))).toHaveLength(1);
  });

  it('next and today move the date by the view\'s period', () => {
    const onDateChange = vi.fn();
    const m = mount(Calendar, {...base, defaultView: 'month', onDateChange});
    const btn = (label) => all(m.tree, (e) => e.props.accessibilityLabel === label && typeof e.props.onPress === 'function')[0];
    btn('Próximo').props.onPress();
    expect(onDateChange).toHaveBeenLastCalledWith('2026-12-14');
    btn('Hoje, Sábado, 14 de novembro de 2026').props.onPress();
    expect(onDateChange).toHaveBeenLastCalledWith('2026-11-14');
  });

  it('selecting an event reports the occurrence, marks it and opens its details; closing clears the panel', () => {
    const onEventClick = vi.fn();
    const m = mount(Calendar, {...base, defaultView: 'week', events: EVENTS, calendars: CALS, onEventClick});
    const grid = one(m.tree, 'TimeGrid');
    const occ = grid.props.idx.byDay.get('2026-11-14').find((o) => o.id === 'cut');
    grid.props.openEvent(occ);
    expect(onEventClick).toHaveBeenCalledWith(expect.objectContaining({id: 'cut', key: 'cut', startKey: '2026-11-14'}));
    expect(one(m.tree, 'TimeGrid').props.selected).toBe('cut');
    const details = one(m.tree, 'Details');
    expect(details.props.occ.id).toBe('cut');
    expect(details.props.calName).toBe('Trabalho');
    details.props.onClose();
    expect(all(m.tree, named('Details'))).toHaveLength(0);
  });

  it('pressing the grid opens quick add at the slot; the typed text becomes the event', () => {
    const onEventsChange = vi.fn();
    const onEventCreate = vi.fn();
    const m = mount(Calendar, {...base, defaultView: 'day', onEventsChange, onEventCreate});
    const s = Date.parse('2026-11-14T18:00:00Z'); // 15:00 in São Paulo
    one(m.tree, 'TimeGrid').props.openQuick(s, s + 3600000);
    const input = all(m.tree, (e) => typeof e.props.onChangeText === 'function' && e.props.accessibilityLabel === 'Novo evento')[0];
    input.props.onChangeText('Pigmentação @Centro');
    all(m.tree, (e) => typeof e.props.onSubmitEditing === 'function' && e.props.accessibilityLabel === 'Novo evento')[0].props.onSubmitEditing();
    expect(onEventCreate).toHaveBeenCalledTimes(1);
    const ev = onEventCreate.mock.calls[0][0];
    expect(ev).toMatchObject({title: 'Pigmentação', location: 'Centro', start: '2026-11-14T18:00:00.000Z', end: '2026-11-14T19:00:00.000Z'});
    expect(onEventsChange.mock.calls[0][1].label).toBe('Evento criado');
  });

  it('readOnly never opens quick add', () => {
    const m = mount(Calendar, {...base, defaultView: 'day', readOnly: true});
    one(m.tree, 'TimeGrid').props.openQuick(NOW, NOW + 3600000);
    expect(all(m.tree, named('Sheet'))).toHaveLength(0);
  });

  it('a keyboard / screen-reader move goes through onBeforeEventChange, which can veto it', async () => {
    const onEventChange = vi.fn();
    let allow = false;
    const m = mount(Calendar, {...base, defaultView: 'week', defaultEvents: EVENTS, onEventChange, onBeforeEventChange: () => allow});
    const occ = () => one(m.tree, 'TimeGrid').props.idx.byDay.get('2026-11-14').find((o) => o.id === 'cut');
    await m.act(() => one(m.tree, 'TimeGrid').props.nudge(occ(), 'move', 1));
    expect(onEventChange).not.toHaveBeenCalled();
    allow = true;
    await m.act(() => one(m.tree, 'TimeGrid').props.nudge(occ(), 'move', 1));
    expect(onEventChange).toHaveBeenCalledWith(expect.objectContaining({id: 'cut', start: '2026-11-14T13:15:00.000Z', end: '2026-11-14T14:15:00.000Z'}), expect.objectContaining({label: 'Evento movido'}));
  });

  it('deleting a recurring occurrence asks the scope first', () => {
    const onEventsChange = vi.fn();
    const m = mount(Calendar, {...base, defaultView: 'week', defaultEvents: EVENTS, onEventsChange});
    const occ = one(m.tree, 'TimeGrid').props.idx.byDay.get('2026-11-09').find((o) => o.title === 'Reunião');
    one(m.tree, 'TimeGrid').props.requestDelete(occ);
    expect(onEventsChange).not.toHaveBeenCalled();
    const choice = all(m.tree, (e) => e.props.label === 'Só este evento' && typeof e.props.onPress === 'function')[0];
    choice.props.onPress();
    expect(onEventsChange).toHaveBeenCalledTimes(1);
    expect(onEventsChange.mock.calls[0][1].label).toBe('Evento excluído');
    expect(one(m.tree, 'TimeGrid').props.idx.byDay.get('2026-11-09') ?? []).toHaveLength(0);
  });

  it('a rejected persistence hook rolls the change back', async () => {
    const onEventsChange = vi.fn();
    const m = mount(Calendar, {...base, defaultView: 'day', defaultEvents: EVENTS, onEventsChange, onEventDelete: () => Promise.reject(new Error('offline'))});
    const occ = one(m.tree, 'TimeGrid').props.idx.byDay.get('2026-11-14').find((o) => o.id === 'cut');
    await m.act(() => one(m.tree, 'TimeGrid').props.requestDelete(occ));
    expect(onEventsChange.mock.calls.map((c) => c[1].label)).toEqual(['Evento excluído', 'rollback']);
    expect(one(m.tree, 'TimeGrid').props.idx.byDay.get('2026-11-14').map((o) => o.id)).toContain('cut');
  });

  it('reports the visible range and lazily loads it once', async () => {
    const onRangeChange = vi.fn();
    const loadEvents = vi.fn(async () => []);
    const m = mount(Calendar, {...base, defaultView: 'week', weekStart: 0, onRangeChange, loadEvents});
    await m.act(() => undefined);
    expect(onRangeChange).toHaveBeenCalledWith(expect.objectContaining({view: 'week', start: '2026-11-08', end: '2026-11-14'}));
    expect(loadEvents.mock.calls.map((c) => [c[0].start, c[0].end])).toEqual([['2026-11-08', '2026-11-14'], ['2026-11-01', '2026-11-07'], ['2026-11-15', '2026-11-21']]);
  });
});
