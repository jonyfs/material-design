/* Calendar — strings and stylesheet. Plain data, concatenated before Calendar.jsx. */

const CAL_STRINGS = {
  'pt-BR': {
    today: 'Hoje', prev: 'Anterior', next: 'Próximo', day: 'Dia', week: 'Semana', workweek: 'Semana útil', days: 'dias', month: 'Mês', year: 'Ano', list: 'Lista', timeline: 'Recursos',
    views: 'Visão', search: 'Buscar eventos', searchHint: 'com:ana local:sala cal:trabalho status:tentativo', goTo: 'Ir para data', goToHint: '15/03, próxima sexta, março 2027',
    newEvent: 'Novo evento', quickHint: 'Ex.: almoço com Ana terça 12h @Centro', more: n => `+${n} mais`, events: n => (n === 1 ? '1 evento' : `${n} eventos`),
    allDay: 'Dia inteiro', untitled: '(sem título)', busy: 'Ocupado', save: 'Salvar', cancel: 'Cancelar', close: 'Fechar', edit: 'Editar', duplicate: 'Duplicar', delete: 'Excluir',
    moreOptions: 'Mais opções', title: 'Título', start: 'Início', end: 'Fim', timeZone: 'Fuso horário', repeat: 'Repetir', calendar: 'Calendário', location: 'Local',
    conference: 'Link da videochamada', guests: 'Convidados (separados por vírgula)', status: 'Status', visibility: 'Visibilidade', description: 'Descrição',
    confirmed: 'Confirmado', tentative: 'Tentativo', cancelled: 'Cancelado', public: 'Padrão', private: 'Privado',
    repeatNone: 'Não se repete', repeatDaily: 'Todos os dias', repeatWeekdays: 'Dias úteis (seg–sex)', repeatWeekly: d => `Semanal às ${d}`, repeatMonthly: d => `Mensal no dia ${d}`,
    repeatMonthlyNth: (n, d) => `Mensal no ${n}º ${d}`, repeatLastWeekday: 'Último dia útil do mês', repeatYearly: 'Anual', repeatCustom: 'Personalizado (RRULE)',
    scopeTitle: 'Evento recorrente', scopeEdit: 'Aplicar a qual ocorrência?', scopeDelete: 'Excluir qual ocorrência?', scopeThis: 'Só este evento', scopeFollowing: 'Este e os seguintes', scopeAll: 'Todos os eventos',
    endBeforeStart: 'O fim precisa ser depois do início.', readOnly: 'Somente leitura', conflict: 'Conflita com', join: 'Entrar', startsIn: m => (m < 60 ? `em ${m} min` : `em ${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim()),
    happening: 'Acontecendo agora', nextUp: 'Próximo', noEvents: 'Nenhum evento', noEventsHint: 'Clique na grade ou pressione C para criar.', freeDay: 'Sem compromissos hoje',
    moved: 'Evento movido', resized: 'Duração alterada', created: 'Evento criado', deleted: 'Evento excluído', updated: 'Evento atualizado', duplicated: 'Evento duplicado',
    undo: 'Desfazer', undone: 'Desfeito', redone: 'Refeito', reverted: 'Não foi possível salvar — alteração revertida', imported: n => `${n} eventos importados`,
    calendars: 'Calendários', week_short: 'S', weekNumber: n => `Semana ${n}`, above: n => `${n} acima`, below: n => `${n} abaixo`, holiday: 'Feriado', selected: 'selecionado',
    nextFree: 'Próximo horário livre', freeAt: t => `Livre ${t}`, noFree: 'Sem horário livre nos próximos 30 dias', export: 'Exportar .ics', import: 'Importar .ics', print: 'Imprimir',
    zoomIn: 'Aumentar zoom', zoomOut: 'Diminuir zoom', shortcuts: 'Atalhos de teclado', showSidebar: 'Mostrar painel', hideSidebar: 'Ocultar painel', loading: 'Carregando…',
    groupBy: 'Agrupar por', sortBy: 'Ordenar por', byDay: 'Dia', byWeek: 'Semana', byCalendar: 'Calendário', byStart: 'Início', byDuration: 'Duração', byTitle: 'Título',
    now: 'Agora', recurring: 'Recorrente', video: 'Videochamada', attendees: n => (n === 1 ? '1 convidado' : `${n} convidados`), busyTotal: h => `${h} ocupado`,
    lessDense: 'Menos', moreDense: 'Mais', hideWeekends: 'Ocultar fins de semana', weekNumbers: 'Números de semana', compactDensity: 'Densidade compacta', heat: 'Densidade de eventos', resource: 'Recurso', dayView: d => `Abrir ${d}`,
    announceMove: (t, w) => `${t} movido para ${w}`, announceResize: (t, w) => `${t} agora termina ${w}`, announceCreate: (t, w) => `${t} criado ${w}`,
    help: [['D W M Y L R', 'Dia, semana, mês, ano, lista, recursos'], ['T', 'Ir para hoje'], ['J / K · PageDown / PageUp', 'Próximo / anterior'], ['C', 'Novo evento'], ['/', 'Buscar'], ['G', 'Ir para data'], ['F', 'Próximo horário livre'],
      ['Setas', 'Navegar entre dias e eventos'], ['Enter', 'Abrir evento ou dia'], ['Alt + setas', 'Mover evento (15 min / 1 dia)'], ['Shift + ↑ ↓', 'Mudar duração'], ['Delete', 'Excluir'], ['Ctrl+Z / Ctrl+Shift+Z', 'Desfazer / refazer'], ['+ / −', 'Zoom da grade'], ['Esc', 'Fechar / cancelar arraste'], ['?', 'Esta ajuda']],
  },
  en: {
    today: 'Today', prev: 'Previous period', next: 'Next period', day: 'Day', week: 'Week', workweek: 'Work week', days: 'days', month: 'Month', year: 'Year', list: 'List', timeline: 'Resources',
    views: 'Calendar view', search: 'Search events', searchHint: 'with:ana at:room cal:work status:tentative', goTo: 'Go to date', goToHint: '03/15, next friday, march 2027',
    newEvent: 'New event', quickHint: 'e.g. Lunch with Ana Tuesday 12pm @Downtown', more: n => `+${n} more`, events: n => (n === 1 ? '1 event' : `${n} events`),
    allDay: 'All day', untitled: 'Untitled event', busy: 'Busy', save: 'Save', cancel: 'Cancel', close: 'Close', edit: 'Edit', duplicate: 'Duplicate', delete: 'Delete',
    moreOptions: 'More options', title: 'Title', start: 'Start', end: 'End', timeZone: 'Time zone', repeat: 'Repeat', calendar: 'Calendar', location: 'Location',
    conference: 'Video call link', guests: 'Guests (comma separated)', status: 'Status', visibility: 'Visibility', description: 'Description',
    confirmed: 'Confirmed', tentative: 'Tentative', cancelled: 'Cancelled', public: 'Default', private: 'Private',
    repeatNone: 'Does not repeat', repeatDaily: 'Daily', repeatWeekdays: 'Every weekday (Mon–Fri)', repeatWeekly: d => `Weekly on ${d}`, repeatMonthly: d => `Monthly on day ${d}`,
    repeatMonthlyNth: (n, d) => `Monthly on the ${n}th ${d}`, repeatLastWeekday: 'Last weekday of the month', repeatYearly: 'Yearly', repeatCustom: 'Custom (RRULE)',
    scopeTitle: 'Recurring event', scopeEdit: 'Which events do you want to change?', scopeDelete: 'Which events do you want to delete?', scopeThis: 'This event', scopeFollowing: 'This and following events', scopeAll: 'All events',
    endBeforeStart: 'End must be after start.', readOnly: 'Read-only', conflict: 'Conflicts with', join: 'Join', startsIn: m => (m < 60 ? `in ${m} min` : `in ${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + ' min' : ''}`.trim()),
    happening: 'Happening now', nextUp: 'Next', noEvents: 'No events to show', noEventsHint: 'Use New event to add one.', freeDay: 'Nothing scheduled today',
    moved: 'Event moved', resized: 'Event duration changed', created: 'Event created', deleted: 'Event deleted', updated: 'Event updated', duplicated: 'Event duplicated',
    undo: 'Undo', undone: 'Change undone', redone: 'Redone', reverted: 'Could not save the change. It was reverted.', imported: n => `${n} events imported`,
    calendars: 'Calendars', week_short: 'W', weekNumber: n => `Week ${n}`, above: n => `${n} above`, below: n => `${n} below`, holiday: 'Holiday', selected: 'selected',
    nextFree: 'Next free slot', freeAt: t => `Free ${t}`, noFree: 'No free slot in the next 30 days', export: 'Export .ics', import: 'Import .ics', print: 'Print',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', shortcuts: 'Keyboard shortcuts', showSidebar: 'Show panel', hideSidebar: 'Hide panel', loading: 'Loading events…',
    groupBy: 'Group by', sortBy: 'Sort by', byDay: 'Day', byWeek: 'Week', byCalendar: 'Calendar', byStart: 'Start', byDuration: 'Duration', byTitle: 'Title',
    now: 'Now', recurring: 'Recurring', video: 'Video call', attendees: n => (n === 1 ? '1 guest' : `${n} guests`), busyTotal: h => `${h} busy`,
    lessDense: 'Less', moreDense: 'More', hideWeekends: 'Hide weekends', weekNumbers: 'Week numbers', compactDensity: 'Compact density', heat: 'Event density', resource: 'Resource', dayView: d => `Open ${d}`,
    announceMove: (t, w) => `${t} moved to ${w}`, announceResize: (t, w) => `${t} now ends ${w}`, announceCreate: (t, w) => `${t} created ${w}`,
    help: [['D W M Y L R', 'Day, week, month, year, list, resources'], ['T', 'Today'], ['J / K · PageDown / PageUp', 'Next / previous'], ['C', 'New event'], ['/', 'Search'], ['G', 'Go to date'], ['F', 'Next free slot'],
      ['Arrows', 'Move between days and events'], ['Enter', 'Open event or day'], ['Alt + arrows', 'Move event (15 min / 1 day)'], ['Shift + ↑ ↓', 'Change duration'], ['Delete', 'Delete'], ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / redo'], ['+ / −', 'Grid zoom'], ['Esc', 'Close / cancel drag'], ['?', 'This help']],
  },
};

/* Scoped stylesheet. Every colour is a role variable the root sets from `useTheme()`, so the 101 themes,
   dark mode and contrast levels flow in through the ThemeProvider exactly as for every other component. */
const CAL_CSS = `
.mdcal{position:relative;display:flex;flex-direction:column;height:var(--cal-h,720px);min-height:320px;background:var(--c-surface);color:var(--c-onSurface);font:var(--ts-bodyMedium);letter-spacing:var(--ls-bodyMedium);border-radius:var(--r-l);overflow:hidden;contain:layout paint;-webkit-tap-highlight-color:transparent}
.mdcal *{box-sizing:border-box}
:where(.mdcal) :where(button,input,select,textarea){font:inherit;color:inherit;letter-spacing:inherit}
.mdcal:focus{outline:none}
.mdcal :focus-visible{outline:3px solid var(--c-secondary);outline-offset:2px}
.mdcal .ms{font-family:'Material Symbols Outlined';font-weight:normal;font-style:normal;font-size:20px;line-height:1;letter-spacing:normal;text-transform:none;display:inline-block;white-space:nowrap;direction:ltr;-webkit-font-smoothing:antialiased;font-variation-settings:'FILL' 0,'wght' 400,'GRAD' 0,'opsz' 20;user-select:none;flex:none}
.mdcal .ms.fill{font-variation-settings:'FILL' 1,'wght' 400,'GRAD' 0,'opsz' 20}
.mdcal .sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* toolbar */
.mdcal-bar{display:flex;align-items:center;gap:8px;padding:8px 12px;min-height:64px;flex-wrap:wrap;border-bottom:1px solid var(--c-outlineVariant)}
.mdcal-title{font:var(--ts-titleLarge);letter-spacing:var(--ls-titleLarge);margin:0 8px;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mdcal.expanded .mdcal-bar{flex-wrap:nowrap}
.mdcal-sp{flex:1}
.mdcal-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;min-width:40px;padding:0 16px;border:none;border-radius:var(--r-full);background:transparent;color:var(--c-primary);font:var(--ts-labelLarge);letter-spacing:var(--ls-labelLarge);cursor:pointer;white-space:nowrap;isolation:isolate}
.mdcal-btn::before{content:'';position:absolute;inset:0;border-radius:inherit;background:currentColor;opacity:0;transition:opacity 150ms;z-index:-1}
.mdcal-btn:hover::before{opacity:.08}.mdcal-btn:active::before{opacity:.12}
.mdcal-btn.outlined{border:1px solid var(--c-outline);color:var(--c-onSurfaceVariant)}
.mdcal-btn.tonal{background:var(--c-secondaryContainer);color:var(--c-onSecondaryContainer)}
.mdcal-btn.filled{background:var(--c-primary);color:var(--c-onPrimary)}
.mdcal-btn.icon{padding:0;width:40px;color:var(--c-onSurfaceVariant)}
.mdcal-btn.danger{color:var(--c-error)}
.mdcal-btn:disabled{opacity:.38;cursor:default}.mdcal-btn:disabled::before{display:none}
.mdcal-btn::after{content:'';position:absolute;inset:-4px}
.mdcal-seg{display:inline-flex;height:40px;border:1px solid var(--c-outline);border-radius:var(--r-full);overflow:hidden}
.mdcal-seg button{position:relative;border:none;border-inline-start:1px solid var(--c-outline);background:transparent;padding:0 14px;font:var(--ts-labelLarge);letter-spacing:var(--ls-labelLarge);color:var(--c-onSurface);cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-width:48px;justify-content:center}
.mdcal-seg button:first-child{border-inline-start:none}
.mdcal-seg button[aria-pressed=true]{background:var(--c-secondaryContainer);color:var(--c-onSecondaryContainer)}
.mdcal-seg button:hover{background:color-mix(in srgb,var(--c-onSurface) 8%,transparent)}
.mdcal-seg button[aria-pressed=true]:hover{background:color-mix(in srgb,var(--c-onSecondaryContainer) 8%,var(--c-secondaryContainer))}
.mdcal-field{display:flex;align-items:center;gap:8px;height:40px;padding:0 12px;border-radius:var(--r-full);background:var(--c-surfaceContainerHigh);color:var(--c-onSurfaceVariant);min-width:0}
.mdcal-field input{border:none;background:transparent;outline:none;min-width:0;flex:1;color:var(--c-onSurface)}
.mdcal-field input::placeholder{color:var(--c-onSurfaceVariant)}
.mdcal-field:focus-within{outline:2px solid var(--c-primary)}
.mdcal-select{height:40px;border-radius:var(--r-s);border:1px solid var(--c-outline);background:var(--c-surface);padding:0 8px;color:var(--c-onSurface)}
/* body */
.mdcal-body{flex:1;display:flex;min-height:0;position:relative}
.mdcal-main{flex:1;min-width:0;display:flex;flex-direction:column;position:relative}
.mdcal-view{flex:1;min-height:0;display:flex;flex-direction:column;animation:mdcal-in var(--mo-d) var(--mo-e) both}
.mdcal-view[data-dir=next]{animation-name:mdcal-in-next}.mdcal-view[data-dir=prev]{animation-name:mdcal-in-prev}
@keyframes mdcal-in{from{opacity:0;transform:scale(.985)}to{opacity:1;transform:none}}
@keyframes mdcal-in-next{from{opacity:0;transform:translateX(24px)}to{opacity:1;transform:none}}
@keyframes mdcal-in-prev{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}
/* sidebar */
.mdcal-side{width:272px;flex:none;padding:12px;overflow:auto;border-inline-end:1px solid var(--c-outlineVariant);display:flex;flex-direction:column;gap:16px;background:var(--c-surfaceContainerLow)}
.mdcal-side h3{font:var(--ts-titleSmall);letter-spacing:var(--ls-titleSmall);margin:4px 4px 8px;color:var(--c-onSurfaceVariant)}
.mdcal-mini{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font:var(--ts-labelMedium)}
.mdcal-mini .wd{color:var(--c-onSurfaceVariant);height:24px;line-height:24px;text-transform:uppercase;font:var(--ts-labelSmall)}
.mdcal-mini button{position:relative;height:32px;border:none;border-radius:var(--r-full);background:transparent;color:var(--c-onSurface);cursor:pointer;font:var(--ts-labelMedium)}
.mdcal-mini button.out{color:var(--c-onSurfaceVariant)}
.mdcal-mini button.inrange{background:var(--c-secondaryContainer);color:var(--c-onSecondaryContainer);border-radius:var(--r-xs)}
.mdcal-mini button.today{background:var(--c-primary);color:var(--c-onPrimary);border-radius:var(--r-full)}
.mdcal-mini button:hover{outline:1px solid var(--c-outline)}
.mdcal-mini button .dot{position:absolute;left:50%;bottom:3px;width:4px;height:4px;margin-left:-2px;border-radius:2px;background:currentColor;opacity:.7}
.mdcal-minihead{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;font:var(--ts-titleSmall);padding-inline-start:8px}
.mdcal-cals label{display:flex;align-items:center;gap:10px;min-height:40px;padding:0 8px;border-radius:var(--r-full);cursor:pointer;font:var(--ts-labelLarge)}
.mdcal-cals label:hover{background:color-mix(in srgb,var(--c-onSurface) 8%,transparent)}
.mdcal-cals input{appearance:none;width:18px;height:18px;border-radius:2px;border:2px solid var(--cal-c);margin:0;display:grid;place-items:center;flex:none;cursor:pointer}
.mdcal-cals input:checked{background:var(--cal-c)}
.mdcal-cals input:checked::after{content:'';width:5px;height:10px;border:solid var(--cal-on);border-width:0 2px 2px 0;transform:translateY(-1px) rotate(45deg)}
.mdcal-cals .n{margin-inline-start:auto;color:var(--c-onSurfaceVariant);font:var(--ts-labelSmall)}
.mdcal-summary{border-radius:var(--r-l);background:var(--c-surfaceContainerHighest);padding:16px;display:flex;flex-direction:column;gap:6px}
.mdcal-summary .hero{font:var(--ts-headlineSmallEmphasized);letter-spacing:var(--ls-headlineSmallEmphasized);color:var(--c-onSurface)}
.mdcal-summary .meta{color:var(--c-onSurfaceVariant);font:var(--ts-bodySmall)}
/* time grid */
.mdcal-grid{flex:1;display:flex;flex-direction:column;min-height:0}
.mdcal-head{display:flex;border-bottom:1px solid var(--c-outlineVariant);background:var(--c-surface);z-index:3;padding-inline-end:var(--sbw,0px)}
.mdcal-gut{flex:none;width:var(--gut,64px);display:flex;flex-direction:column;align-items:flex-end;justify-content:flex-end;padding:4px 8px;color:var(--c-onSurfaceVariant);font:var(--ts-labelSmall)}
.mdcal-dh{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;padding:6px 2px 8px;gap:2px;border:none;background:transparent;cursor:pointer;color:var(--c-onSurfaceVariant);border-radius:var(--r-m)}
.mdcal-dh .wd{font:var(--ts-labelMedium);text-transform:uppercase;letter-spacing:.8px}
.mdcal-dh .num{width:44px;height:44px;border-radius:var(--r-full);display:grid;place-items:center;font:var(--ts-headlineSmall);color:var(--c-onSurface);transition:background var(--mo-d) var(--mo-e)}
.mdcal-dh:hover .num{background:color-mix(in srgb,var(--c-onSurface) 8%,transparent)}
.mdcal-dh.today .wd{color:var(--c-primary)}
.mdcal-dh.today .num{background:var(--c-primary);color:var(--c-onPrimary);font:var(--ts-headlineSmallEmphasized)}
.mdcal-dh .hol{font:var(--ts-labelSmall);color:var(--c-tertiary);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 4px}
.mdcal-dh .cnt{font:var(--ts-labelSmall);color:var(--c-onSurfaceVariant)}
.mdcal-allday{display:flex;border-bottom:1px solid var(--c-outlineVariant);position:relative;padding-inline-end:var(--sbw,0px)}
.mdcal-allday .lanes{flex:1;position:relative;min-height:28px}
.mdcal-scroll{flex:1;overflow:auto;position:relative;overscroll-behavior:contain;scrollbar-gutter:stable}
.mdcal-tg{display:flex;position:relative}
.mdcal-hours{flex:none;width:var(--gut,64px);position:relative}
.mdcal-hours span{position:absolute;right:8px;transform:translateY(-50%);font:var(--ts-labelSmall);color:var(--c-onSurfaceVariant);white-space:nowrap}
.mdcal-hours.alt span{right:auto;left:8px}
.mdcal-cols{flex:1;display:flex;position:relative;min-width:0}
.mdcal-col{flex:1;min-width:0;position:relative;border-inline-start:1px solid var(--c-outlineVariant);background-image:repeating-linear-gradient(to bottom,var(--c-outlineVariant) 0 1px,transparent 1px var(--hh));touch-action:pan-y}
.mdcal-col.weekend{background-color:color-mix(in srgb,var(--c-surfaceContainerLow) 70%,transparent)}
.mdcal-off{position:absolute;left:0;right:0;background:var(--c-surfaceContainerLow);pointer-events:none}
.mdcal-off.blocked{background:repeating-linear-gradient(135deg,var(--c-surfaceContainer) 0 6px,var(--c-surfaceContainerHigh) 6px 12px)}
.mdcal-now{position:absolute;left:-1px;right:0;height:2px;background:var(--c-error);z-index:4;pointer-events:none;transition:top 1s linear}
.mdcal-now::before{content:'';position:absolute;left:-6px;top:-5px;width:12px;height:12px;border-radius:6px;background:var(--c-error)}
.mdcal-ovf{position:absolute;left:50%;transform:translateX(-50%);z-index:5;height:24px;padding:0 10px;border-radius:var(--r-full);border:none;background:var(--c-inverseSurface);color:var(--c-inverseOnSurface);font:var(--ts-labelSmall);cursor:pointer;display:flex;align-items:center;gap:2px;box-shadow:var(--el-1)}
/* events */
.mdcal-ev{position:absolute;display:flex;flex-direction:column;overflow:hidden;padding:4px 6px 2px 8px;border-radius:var(--r-s);background:var(--ev-bg);color:var(--ev-fg);border:1px solid var(--c-surface);cursor:pointer;user-select:none;text-align:start;font:var(--ts-labelMedium);letter-spacing:var(--ls-labelMedium);transition:border-radius var(--mo-df) var(--mo-e),box-shadow var(--mo-df) var(--mo-e),opacity 150ms;touch-action:none;z-index:2}
.mdcal-ev::before{content:'';position:absolute;inset:0 auto 0 0;width:4px;background:var(--ev-accent)}
.mdcal-ev:hover{box-shadow:var(--el-1);z-index:3}
.mdcal-ev .t{font:var(--ts-labelLarge);letter-spacing:var(--ls-labelLarge);overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--lines,2);word-break:break-word}
.mdcal-ev .m{font:var(--ts-labelSmall);opacity:.92;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center;gap:3px}
.mdcal-ev .m .ms{font-size:14px}
.mdcal-ev.short{flex-direction:row;align-items:center;gap:6px;padding-top:0;padding-bottom:0}
.mdcal-ev.short .t{-webkit-line-clamp:1;flex:none;max-width:70%}
.mdcal-ev.past{background:var(--ev-bg-past)}
.mdcal-ev.tentative{background:repeating-linear-gradient(135deg,var(--ev-bg) 0 8px,var(--c-surface) 8px 12px);border:1.5px dashed var(--ev-accent)}
.mdcal-ev.cancelled .t{text-decoration:line-through}
.mdcal-ev.cancelled{opacity:.72}
.mdcal-ev.sel{border-radius:var(--r-l);outline:2px solid var(--c-primary);outline-offset:1px;z-index:6;box-shadow:var(--el-2)}
.mdcal-ev.dragging{opacity:.35}
.mdcal-ev.ghost{opacity:.95;box-shadow:var(--el-3);border-radius:var(--r-l);z-index:20;pointer-events:none;transition:none}
.mdcal-ev .rz{position:absolute;left:0;right:0;bottom:0;height:8px;cursor:ns-resize}
.mdcal-ev .rz::after{content:'';position:absolute;left:50%;bottom:2px;width:16px;height:3px;margin-left:-8px;border-radius:2px;background:currentColor;opacity:0;transition:opacity 150ms}
.mdcal-ev:hover .rz::after,.mdcal-ev.sel .rz::after{opacity:.5}
.mdcal-ev.ro{cursor:default}
.mdcal-tip{position:absolute;z-index:30;left:4px;top:-26px;padding:2px 8px;border-radius:var(--r-xs);background:var(--c-inverseSurface);color:var(--c-inverseOnSurface);font:var(--ts-labelMedium);white-space:nowrap;pointer-events:none}
.mdcal-bar-ev{position:absolute;height:22px;border-radius:var(--r-xs);padding:0 8px;display:flex;align-items:center;gap:4px;background:var(--ev-bg);color:var(--ev-fg);font:var(--ts-labelMedium);letter-spacing:var(--ls-labelMedium);overflow:hidden;white-space:nowrap;cursor:pointer;border:none;text-align:start;user-select:none;touch-action:none;transition:border-radius var(--mo-df) var(--mo-e)}
.mdcal-bar-ev span.tt{overflow:hidden;text-overflow:ellipsis}
.mdcal-bar-ev.clipS{border-start-start-radius:0;border-end-start-radius:0}.mdcal-bar-ev.clipE{border-start-end-radius:0;border-end-end-radius:0}
.mdcal-bar-ev.dot{background:transparent;color:var(--c-onSurface)}
.mdcal-bar-ev.dot::before{content:'';width:8px;height:8px;border-radius:4px;background:var(--ev-accent);flex:none}
.mdcal-bar-ev.dot:hover{background:color-mix(in srgb,var(--c-onSurface) 8%,transparent)}
.mdcal-bar-ev.sel{outline:2px solid var(--c-primary);outline-offset:1px;border-radius:var(--r-m);z-index:6}
.mdcal-bar-ev.tentative{background:transparent;border:1.5px dashed var(--ev-accent);color:var(--c-onSurface)}
.mdcal-bar-ev.cancelled span.tt{text-decoration:line-through}
.mdcal-bar-ev.past:not(.dot){background:var(--ev-bg-past)}
.mdcal-bar-ev.ghost{box-shadow:var(--el-3);pointer-events:none;z-index:20;opacity:.95}
/* month */
.mdcal-month{flex:1;display:flex;flex-direction:column;min-height:0}
.mdcal-mhead{display:grid;grid-template-columns:var(--wkcol,0px) repeat(var(--cols),1fr);border-bottom:1px solid var(--c-outlineVariant)}
.mdcal-mhead div{text-align:center;padding:8px 0;font:var(--ts-labelMedium);color:var(--c-onSurfaceVariant);text-transform:uppercase;letter-spacing:.8px}
.mdcal-mrows{flex:1;display:grid;grid-template-rows:repeat(var(--rows),1fr);min-height:0}
.mdcal-mrow{position:relative;display:grid;grid-template-columns:var(--wkcol,0px) repeat(var(--cols),1fr);border-bottom:1px solid var(--c-outlineVariant);min-height:0}
.mdcal-cell{position:relative;border-inline-start:1px solid var(--c-outlineVariant);padding:4px;min-width:0;cursor:default;outline-offset:-3px}
.mdcal-cell.out{background:var(--c-surfaceContainerLow)}
.mdcal-cell.out .dn{color:var(--c-onSurfaceVariant)}
.mdcal-cell.wknd{background:color-mix(in srgb,var(--c-surfaceContainerLow) 60%,transparent)}
.mdcal-cell .dn{display:inline-grid;place-items:center;min-width:28px;height:28px;padding:0 4px;border-radius:var(--r-full);font:var(--ts-labelLarge);border:none;background:transparent;cursor:pointer;color:var(--c-onSurface)}
.mdcal-cell .dn:hover{background:color-mix(in srgb,var(--c-onSurface) 8%,transparent)}
.mdcal-cell.today .dn{background:var(--c-primary);color:var(--c-onPrimary)}
.mdcal-cell .hol{font:var(--ts-labelSmall);color:var(--c-tertiary);margin-inline-start:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;vertical-align:middle;display:inline-block;max-width:calc(100% - 40px)}
.mdcal-cell.drop{background:color-mix(in srgb,var(--c-primary) 10%,transparent)}
.mdcal-wk{font:var(--ts-labelSmall);color:var(--c-onSurfaceVariant);padding:8px 4px;text-align:center}
.mdcal-moreb{position:absolute;height:20px;border:none;background:transparent;color:var(--c-onSurfaceVariant);font:var(--ts-labelMedium);padding:0 8px;border-radius:var(--r-xs);cursor:pointer;text-align:start}
.mdcal-moreb:hover{background:color-mix(in srgb,var(--c-onSurface) 8%,transparent);color:var(--c-onSurface)}
.mdcal-agg{position:absolute;height:22px;border-radius:var(--r-full);background:var(--c-secondaryContainer);color:var(--c-onSecondaryContainer);border:none;font:var(--ts-labelMedium);padding:0 10px;cursor:pointer}
/* year */
.mdcal-year{flex:1;overflow:auto;padding:16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:20px 24px;align-content:start}
.mdcal-ym h4{margin:0 0 6px;font:var(--ts-titleSmall)}
.mdcal-ym h4 button{border:none;background:none;cursor:pointer;color:var(--c-onSurface);padding:4px 8px;border-radius:var(--r-full);font:inherit}
.mdcal-ym h4 button:hover{background:color-mix(in srgb,var(--c-onSurface) 8%,transparent)}
.mdcal-yg{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
.mdcal-yg .wd{font:var(--ts-labelSmall);text-align:center;color:var(--c-onSurfaceVariant);height:20px}
.mdcal-yg button{height:28px;border:none;border-radius:var(--r-xs);font:var(--ts-labelSmall);cursor:pointer;background:var(--hb,transparent);color:var(--hf,var(--c-onSurface));padding:0}
.mdcal-yg button.today{outline:2px solid var(--c-primary);outline-offset:-2px;border-radius:var(--r-full);font-weight:700}
.mdcal-yg button:hover{outline:1px solid var(--c-outline);outline-offset:-1px}
.mdcal-legend{grid-column:1/-1;display:flex;align-items:center;gap:6px;font:var(--ts-labelSmall);color:var(--c-onSurfaceVariant)}
.mdcal-legend i{width:16px;height:16px;border-radius:var(--r-xs);display:inline-block;border:1px solid var(--c-outlineVariant)}
/* list */
.mdcal-list{flex:1;overflow:auto;position:relative;overscroll-behavior:contain}
.mdcal-lh{position:absolute;left:0;right:0;display:flex;align-items:center;gap:12px;padding:0 16px;background:var(--c-surfaceContainerLow);font:var(--ts-titleSmall);letter-spacing:var(--ls-titleSmall);color:var(--c-onSurface);border-bottom:1px solid var(--c-outlineVariant)}
.mdcal-lh.today{color:var(--c-primary)}
.mdcal-lh .c{margin-inline-start:auto;font:var(--ts-labelSmall);color:var(--c-onSurfaceVariant);text-transform:none}
.mdcal-sticky{position:sticky;top:0;z-index:4;height:40px;margin-bottom:-40px}
.mdcal-sticky .mdcal-lh{position:relative;height:40px;box-shadow:var(--el-1)}
.mdcal-lr{position:absolute;left:0;right:0;display:flex;align-items:center;gap:16px;padding:0 16px;border:none;background:transparent;text-align:start;cursor:pointer;color:var(--c-onSurface)}
.mdcal-lr:hover{background:color-mix(in srgb,var(--c-onSurface) 8%,transparent)}
.mdcal-lr.sel{background:var(--c-secondaryContainer);color:var(--c-onSecondaryContainer)}
.mdcal-lr .tm{width:112px;flex:none;font:var(--ts-labelMedium);color:var(--c-onSurfaceVariant);font-variant-numeric:tabular-nums}
.mdcal-lr .sw{width:12px;height:12px;border-radius:6px;background:var(--ev-accent);flex:none}
.mdcal-lr.tentative .sw{background:transparent;border:2px dashed var(--ev-accent)}
.mdcal-lr .tx{min-width:0;flex:1;display:flex;flex-direction:column}
.mdcal-lr .tx b{font:var(--ts-bodyLarge);letter-spacing:var(--ls-bodyLarge);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:500}
.mdcal-lr .tx span{font:var(--ts-bodySmall);color:var(--c-onSurfaceVariant);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mdcal-lr.past{color:var(--c-onSurfaceVariant)}
.mdcal-lr.cancelled b{text-decoration:line-through}
.mdcal-lnow{position:absolute;left:16px;right:16px;display:flex;align-items:center;gap:8px;color:var(--c-error);font:var(--ts-labelSmall)}
.mdcal-lnow::after{content:'';flex:1;height:2px;background:var(--c-error)}
.mdcal mark{background:var(--c-tertiaryContainer);color:var(--c-onTertiaryContainer);border-radius:2px;padding:0 1px}
.mdcal-ltools{display:flex;align-items:center;gap:8px;padding:8px 16px;border-bottom:1px solid var(--c-outlineVariant);flex-wrap:wrap;font:var(--ts-labelMedium);color:var(--c-onSurfaceVariant)}
/* timeline */
.mdcal-tl{flex:1;overflow:auto;position:relative;overscroll-behavior:contain}
.mdcal-tlh{position:sticky;top:0;z-index:5;display:flex;background:var(--c-surface);border-bottom:1px solid var(--c-outlineVariant)}
.mdcal-tlh .corner{position:sticky;left:0;z-index:6;flex:none;width:var(--rw);background:var(--c-surface);padding:8px 16px;font:var(--ts-labelMedium);color:var(--c-onSurfaceVariant);border-inline-end:1px solid var(--c-outlineVariant)}
.mdcal-tlh .h{flex:none;width:var(--hw);padding:8px 6px;font:var(--ts-labelSmall);color:var(--c-onSurfaceVariant);border-inline-start:1px solid var(--c-outlineVariant)}
.mdcal-tlr{position:absolute;left:0;display:flex}
.mdcal-tlr .name{position:sticky;left:0;z-index:4;flex:none;width:var(--rw);display:flex;flex-direction:column;justify-content:center;padding:0 16px;background:var(--c-surface);border-inline-end:1px solid var(--c-outlineVariant);border-bottom:1px solid var(--c-outlineVariant);font:var(--ts-labelLarge);overflow:hidden}
.mdcal-tlr .name small{font:var(--ts-labelSmall);color:var(--c-onSurfaceVariant);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mdcal-tlr .track{position:relative;border-bottom:1px solid var(--c-outlineVariant);background-image:repeating-linear-gradient(to right,var(--c-outlineVariant) 0 1px,transparent 1px var(--hw))}
.mdcal-tlg{position:absolute;left:0;height:28px;display:flex;align-items:center;padding:0 16px;background:var(--c-surfaceContainerHigh);font:var(--ts-labelMedium);color:var(--c-onSurfaceVariant);z-index:3}
/* surfaces: details, editor, dialogs, popovers, snackbar */
.mdcal-panel{width:360px;flex:none;border-inline-start:1px solid var(--c-outlineVariant);background:var(--c-surfaceContainerLow);overflow:auto;display:flex;flex-direction:column;animation:mdcal-panel var(--mo-d) var(--mo-e) both}
@keyframes mdcal-panel{from{opacity:0;transform:translateX(16px)}to{opacity:1;transform:none}}
.mdcal-sheet{position:absolute;left:0;right:0;bottom:0;max-height:85%;z-index:40;background:var(--c-surfaceContainerLow);border-radius:var(--r-xl) var(--r-xl) 0 0;box-shadow:var(--el-3);overflow:auto;animation:mdcal-sheet var(--mo-d) var(--mo-e) both;display:flex;flex-direction:column}
.mdcal-sheet::before{content:'';display:block;width:32px;height:4px;border-radius:2px;background:var(--c-onSurfaceVariant);opacity:.4;margin:12px auto 0;flex:none}
@keyframes mdcal-sheet{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
.mdcal-scrim{position:absolute;inset:0;background:var(--c-scrim);opacity:.32;z-index:39}
.mdcal-ph{display:flex;align-items:center;gap:4px;padding:8px 8px 0 16px}
.mdcal-pb{padding:8px 24px 24px;display:flex;flex-direction:column;gap:14px}
.mdcal-pb h2{margin:0;font:var(--ts-headlineSmall);letter-spacing:var(--ls-headlineSmall);word-break:break-word}
.mdcal-row{display:flex;gap:14px;align-items:flex-start;font:var(--ts-bodyMedium);color:var(--c-onSurface)}
.mdcal-row>.ms{color:var(--c-onSurfaceVariant);margin-top:1px}
.mdcal-row .sub{color:var(--c-onSurfaceVariant);font:var(--ts-bodySmall)}
.mdcal-row a{color:var(--c-primary)}
.mdcal-sw{width:16px;height:16px;border-radius:var(--r-xs);background:var(--ev-accent);flex:none;margin:2px}
.mdcal-chipline{display:flex;flex-wrap:wrap;gap:6px}
.mdcal-chip{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 12px;border:1px solid var(--c-outline);border-radius:var(--r-s);font:var(--ts-labelLarge);color:var(--c-onSurfaceVariant);background:transparent}
.mdcal-chip.warn{border-color:transparent;background:var(--c-errorContainer);color:var(--c-onErrorContainer)}
.mdcal-chip.ok{border-color:transparent;background:var(--c-secondaryContainer);color:var(--c-onSecondaryContainer)}
.mdcal-form{display:flex;flex-direction:column;gap:14px}
.mdcal-form label{display:flex;flex-direction:column;gap:4px;font:var(--ts-labelMedium);color:var(--c-onSurfaceVariant)}
.mdcal-form input:not([type=checkbox]),.mdcal-form select,.mdcal-form textarea{min-height:48px;padding:8px 12px;border-radius:var(--r-xs);border:1px solid var(--c-outline);background:var(--c-surface);color:var(--c-onSurface);font:var(--ts-bodyLarge);width:100%}
.mdcal-form input:focus,.mdcal-form select:focus,.mdcal-form textarea:focus{outline:2px solid var(--c-primary);outline-offset:-1px;border-color:var(--c-primary)}
.mdcal-form .two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mdcal-form .inline{flex-direction:row;align-items:center;gap:10px;font:var(--ts-bodyLarge);color:var(--c-onSurface);min-height:40px}
.mdcal-form .inline input{width:18px;height:18px;accent-color:var(--c-primary)}
.mdcal-form .err{color:var(--c-error);font:var(--ts-bodySmall)}
.mdcal-form input[aria-invalid=true]{border-color:var(--c-error);outline-color:var(--c-error)}
.mdcal-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}
.mdcal-pop{position:absolute;z-index:45;width:min(380px,calc(100% - 16px));background:var(--c-surfaceContainerHigh);border-radius:var(--r-xl);box-shadow:var(--el-3);padding:16px;display:flex;flex-direction:column;gap:12px;animation:mdcal-pop var(--mo-df) var(--mo-e) both}
@keyframes mdcal-pop{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}
.mdcal-pop input{height:48px;border:none;border-bottom:2px solid var(--c-primary);background:var(--c-surfaceContainerHighest);border-radius:var(--r-xs) var(--r-xs) 0 0;padding:0 12px;font:var(--ts-bodyLarge);color:var(--c-onSurface);width:100%;outline:none}
.mdcal-pop input:focus-visible{outline:none;border-bottom-width:3px}
.mdcal-pop .when{font:var(--ts-bodySmall);color:var(--c-onSurfaceVariant)}
.mdcal-pop .list{display:flex;flex-direction:column;gap:2px;max-height:320px;overflow:auto}
.mdcal-pop .list .mdcal-bar-ev{position:relative;height:28px}
.mdcal-dialog{position:absolute;z-index:50;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,calc(100% - 32px));max-height:calc(100% - 32px);overflow:auto;background:var(--c-surfaceContainerHigh);border-radius:var(--r-xl);padding:24px;box-shadow:var(--el-3);display:flex;flex-direction:column;gap:16px;animation:mdcal-pop var(--mo-d) var(--mo-e) both}
.mdcal-dialog h2{margin:0;font:var(--ts-headlineSmall);letter-spacing:var(--ls-headlineSmall)}
.mdcal-dialog .opt{display:flex;align-items:center;gap:12px;min-height:48px;font:var(--ts-bodyLarge);cursor:pointer}
.mdcal-dialog .opt input{width:20px;height:20px;accent-color:var(--c-primary)}
.mdcal-keys{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;font:var(--ts-bodyMedium)}
.mdcal-keys kbd{font:var(--ts-labelMedium);font-family:var(--cal-mono);background:var(--c-surfaceContainerHighest);border-radius:var(--r-xs);padding:2px 6px;white-space:nowrap;justify-self:start}
.mdcal-snack{position:absolute;left:16px;bottom:16px;z-index:60;min-height:48px;max-width:min(560px,calc(100% - 32px));display:flex;align-items:center;gap:8px;padding:4px 8px 4px 16px;border-radius:var(--r-xs);background:var(--c-inverseSurface);color:var(--c-inverseOnSurface);box-shadow:var(--el-3);font:var(--ts-bodyMedium);animation:mdcal-sheet var(--mo-d) var(--mo-e) both}
.mdcal-snack .mdcal-btn{color:var(--c-inversePrimary)}
.mdcal-fab{position:absolute;right:16px;bottom:16px;z-index:30;height:56px;min-width:56px;padding:0 20px 0 16px;border:none;border-radius:var(--r-l);background:var(--c-primaryContainer);color:var(--c-onPrimaryContainer);display:flex;align-items:center;gap:12px;font:var(--ts-labelLarge);letter-spacing:var(--ls-labelLarge);box-shadow:var(--el-3);cursor:pointer;transition:border-radius var(--mo-df) var(--mo-e),box-shadow 150ms}
.mdcal-fab:hover{box-shadow:var(--el-4)}.mdcal-fab:active{border-radius:var(--r-m)}
.mdcal-fab .ms{font-size:24px}
.mdcal-empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:32px;text-align:center;color:var(--c-onSurfaceVariant)}
.mdcal-empty .ms{font-size:48px;color:var(--c-primary)}
.mdcal-empty b{font:var(--ts-titleMedium);color:var(--c-onSurface)}
.mdcal-skel{position:absolute;left:6px;right:6px;border-radius:var(--r-s);background:var(--c-surfaceContainerHighest);animation:mdcal-pulse 1.4s ease-in-out infinite}
@keyframes mdcal-pulse{50%{opacity:.45}}
.mdcal.compact .mdcal-dh .num{width:36px;height:36px;font:var(--ts-titleLarge)}
.mdcal.compact .mdcal-title{font:var(--ts-titleMedium)}
.mdcal.compact{--gut:48px}
.mdcal.compact .mdcal-bar{padding:6px 8px;gap:4px}
.mdcal.dense .mdcal-ev{padding:1px 4px 1px 7px}
.mdcal.dense .mdcal-ev .t{font:var(--ts-labelMedium)}
@media (prefers-reduced-motion:reduce){.mdcal *,.mdcal *::before{animation:none!important;transition:none!important}}
.mdcal.reduce *,.mdcal.reduce *::before{animation:none!important;transition:none!important}
@media (prefers-contrast:more){.mdcal-ev,.mdcal-bar-ev{border:2px solid var(--ev-fg)}.mdcal-col{background-image:repeating-linear-gradient(to bottom,var(--c-outline) 0 1px,transparent 1px var(--hh))}}
@media print{.mdcal{height:auto!important;background:#fff;color:#000}.mdcal-bar,.mdcal-side,.mdcal-fab,.mdcal-snack,.mdcal-panel,.mdcal-ovf{display:none!important}.mdcal-scroll,.mdcal-list,.mdcal-year{overflow:visible}.mdcal-ev,.mdcal-bar-ev{background:#fff!important;color:#000!important;border:1px solid #000}}
`;
