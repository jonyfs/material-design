import LogicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
const raw = unwrap<typeof LogicModule>(LogicModule);

export interface Task { id: string; title: string; status: string; points: number; assignee: string; labels: string[]; epic: string; doneDay: number | null }
export interface Member { id: string; name: string; first: string; initials: string }
export const TEAM = raw.TEAM as Member[];
export const L = {
  ...raw,
  seedTasks: () => raw.seedTasks() as Task[],
  undoMove: (tasks: Task[], last: NonNullable<S['last']>) => raw.undoMove(tasks as never, last) as {tasks: Task[]; error?: string},
  moveTask: (tasks: Task[], id: string, dir: number, day: number | null = null) => raw.moveTask(tasks as never, id, dir, day as never) as {tasks: Task[]; error?: string},
  filterTasks: (tasks: Task[], f: {assignee?: string; labels?: string[]; query?: string; hideDone?: boolean}) => raw.filterTasks(tasks as never, f) as unknown as Task[],
};
export const member = (id: string) => TEAM.find((m) => m.id === id) ?? TEAM[0];
export const TODAY_DAY = 7;

export interface Milestone { id: string; epic: string; label: string; week: number }
export interface S {
  tasks: Task[];
  order: string[];
  assignee: string;
  labels: string[];
  query: string;
  column: string;
  palette: boolean;
  sheet: boolean;
  menu: string | null;
  picked: string[];
  note: string | null;
  last: {id: string; from: string; to: string; prevDone: number | null} | null;
  milestones: Milestone[];
  zoom: 'month' | 'quarter';
  range: 'epic' | 'label';
  hideDone: boolean;
}
const tasks0 = L.seedTasks();
export const initialState: S = {
  tasks: tasks0, order: tasks0.filter((t) => t.status === 'todo').map((t) => t.id), assignee: 'all', labels: [], query: '', column: 'todo', palette: false, sheet: false, menu: null, picked: [],
  note: null, last: null, zoom: 'quarter', range: 'epic', hideDone: false,
  milestones: [
    {id: 'm1', epic: 'e1', label: 'Onboarding beta', week: 3}, {id: 'm2', epic: 'e1', label: 'Onboarding launch', week: 9},
    {id: 'm3', epic: 'e2', label: 'Invoice migration', week: 5}, {id: 'm4', epic: 'e2', label: 'Legacy shutdown', week: 11},
    {id: 'm5', epic: 'e3', label: 'Design freeze', week: 2}, {id: 'm6', epic: 'e3', label: 'Store release', week: 7},
  ],
};
export const ASSIGNEES = [{label: 'Everyone', value: 'all'}, ...TEAM.map((m) => ({label: m.name, value: m.id}))];
export const epicName = (id: string) => L.EPICS.find((e) => e.id === id)?.name ?? id;
