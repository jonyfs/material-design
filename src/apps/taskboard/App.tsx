import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Board} from './screens/Board';
import {Backlog} from './screens/Backlog';
import {TaskDetail, NewTask} from './screens/TaskForms';
import {Timeline, Reports, Team, MemberDetail} from './screens/Plan';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'board', label: 'Board', icon: 'view_kanban', screen: Board},
  {id: 'backlog', label: 'Backlog', icon: 'format_list_numbered', screen: Backlog},
  {id: 'timeline', label: 'Timeline', icon: 'timeline', screen: Timeline},
  {id: 'reports', label: 'Reports', icon: 'monitoring', screen: Reports},
  {id: 'team', label: 'Team', icon: 'groups', screen: Team},
];

/** Fictional project manager. Sections: Board, Backlog, Timeline, Reports, Team. Details: a task, a new task form, a team member. */
export function TaskTideApp({width}: {width?: number}) {
  return <AppShell name="Task Tide" sections={sections} screens={{task: TaskDetail, 'new-task': NewTask, member: MemberDetail}} initialState={initialState} width={width} />;
}
