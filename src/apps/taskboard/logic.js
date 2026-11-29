/* Pure project-management logic: kanban moves with a WIP limit, backlog order, filters, burndown. Fictional. */
const fx = require('../_shared/fixtures-core');

const COLUMNS = [{id: 'todo', label: 'To do'}, {id: 'doing', label: 'In progress'}, {id: 'review', label: 'In review'}, {id: 'done', label: 'Done'}];
const WIP_LIMIT = 4;
const EPICS = [{id: 'e1', name: 'Onboarding revamp'}, {id: 'e2', name: 'Billing cleanup'}, {id: 'e3', name: 'Mobile polish'}];
const LABELS = ['bug', 'feature', 'ux', 'tech debt'];
const TEAM = fx.people(5, 'task-tide');
const TITLES = ['Fix login redirect', 'Add invite emails', 'Rework empty states', 'Cache invoice totals', 'Audit permission checks', 'Speed up search', 'Write release notes', 'Tidy settings screen',
  'Migrate old reports', 'Add dark theme tokens', 'Handle expired sessions', 'Improve export dialog', 'Review error copy', 'Split billing service', 'Add keyboard shortcuts', 'Refresh onboarding tour',
  'Fix tooltip focus', 'Document the API', 'Trim bundle size', 'Plan retro actions'];

function seedTasks() {
  return TITLES.map((title, i) => {
    const r = fx.rng(`task:${i}`);
    const status = i < 5 ? 'todo' : i < 8 ? 'doing' : i < 11 ? 'review' : i < 16 ? 'done' : 'todo';
    const done = status === 'done';
    return {
      id: `T-${i + 1}`, title, status, points: [1, 2, 3, 5, 8][fx.int(r, 0, 4)], assignee: TEAM[i % TEAM.length].id,
      labels: [LABELS[i % LABELS.length]], epic: EPICS[i % EPICS.length].id, doneDay: done ? 1 + (i % 6) : null,
    };
  });
}

/** Move a task `dir` columns (+1 or -1). Returns {tasks, error?}; a refused move returns the same list. */
function moveTask(tasks, id, dir, day = null) {
  const t = tasks.find((x) => x.id === id);
  const idx = COLUMNS.findIndex((c) => c.id === t.status);
  const to = idx + dir;
  if (to < 0) return {tasks, error: 'Already in the first column.'};
  if (to >= COLUMNS.length) return {tasks, error: 'Already in the last column.'};
  const target = COLUMNS[to].id;
  if (target === 'doing' && tasks.filter((x) => x.status === 'doing').length >= WIP_LIMIT) return {tasks, error: `In progress is at its limit of ${WIP_LIMIT}. Finish something first.`};
  return {tasks: tasks.map((x) => (x.id === id ? {...x, status: target, doneDay: target === 'done' ? day : null} : x))};
}

function reorder(ids, id, dir) {
  const i = ids.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return ids;
  const next = [...ids];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function filterTasks(tasks, {assignee, labels, query, hideDone} = {}) {
  const q = (query || '').trim().toLowerCase();
  return tasks.filter((t) => (!assignee || assignee === 'all' || t.assignee === assignee)
    && (!labels || !labels.length || labels.some((l) => t.labels.includes(l)))
    && (!q || t.title.toLowerCase().includes(q) || t.id.toLowerCase().includes(q))
    && (!hideDone || t.status !== 'done'));
}

/** Remaining points per day 0..days: a straight ideal line and the actual line from tasks' doneDay. */
function burndown(tasks, days) {
  if (!(days > 0)) { const rest = tasks.reduce((s, x) => s + x.points, 0); return {ideal: [rest], actual: [rest]}; }
  const total = tasks.reduce((s, t) => s + t.points, 0);
  const ideal = Array.from({length: days + 1}, (_, d) => Math.round((total * (days - d)) / days * 100) / 100);
  const actual = Array.from({length: days + 1}, (_, d) => total - tasks.filter((t) => t.status === 'done' && t.doneDay !== null && t.doneDay <= d).reduce((s, t) => s + t.points, 0));
  return {ideal, actual};
}

function epicProgress(tasks, epic) {
  const mine = tasks.filter((t) => t.epic === epic);
  const total = mine.reduce((s, t) => s + t.points, 0);
  const done = mine.filter((t) => t.status === 'done').reduce((s, t) => s + t.points, 0);
  return {done, total, pct: total ? done / total : 0};
}

function validateTask(t) {
  if (!String(t.title).trim()) return ['Give the task a title.'];
  if (!(Number(t.points) >= 1 && Number(t.points) <= 13)) return ['Points must be between 1 and 13.'];
  if (!t.assignee) return ['Choose an assignee.'];
  return [];
}

function nextId(tasks) {
  return `T-${tasks.reduce((m, t) => Math.max(m, Number(t.id.split('-')[1])), 0) + 1}`;
}

/** Move `id` one step up or down among the VISIBLE ids by swapping places with that neighbour in the full list. */
function reorderVisible(ids, visible, id, dir) {
  const vi = visible.indexOf(id), vj = vi + dir;
  if (vi < 0 || vj < 0 || vj >= visible.length) return ids;
  const a = ids.indexOf(id), b = ids.indexOf(visible[vj]);
  if (a < 0 || b < 0) return ids;
  const next = [...ids];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

/** Undo exactly one move: only that task changes, and only if it is still where the move left it. */
function undoMove(tasks, last) {
  const t = tasks.find((x) => x.id === last.id);
  if (!t) return {tasks, error: 'That task no longer exists.'};
  if (t.status !== last.to) return {tasks, error: 'This task was moved again, so the move cannot be undone.'};
  if (last.from === 'doing' && tasks.filter((x) => x.status === 'doing').length >= WIP_LIMIT) return {tasks, error: `In progress is at its limit of ${WIP_LIMIT}. Finish something first.`};
  return {tasks: tasks.map((x) => (x.id === last.id ? {...x, status: last.from, doneDay: last.prevDone} : x))};
}

function shiftMilestone(list, id, d, maxWeek = 13) {
  return list.map((m) => (m.id === id ? {...m, week: Math.max(0, Math.min(maxWeek, m.week + d))} : m));
}
const visibleWeeks = (zoom) => (zoom === 'month' ? 5 : 14);

module.exports = {reorderVisible, undoMove, shiftMilestone, visibleWeeks, COLUMNS, WIP_LIMIT, EPICS, LABELS, TEAM, seedTasks, moveTask, reorder, filterTasks, burndown, epicProgress, validateTask, nextId};
