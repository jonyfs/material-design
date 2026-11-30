import React from 'react';
import {View} from '../../../rn';
import {CommandPalette} from '../../../components/navigation/CommandPalette';
import {useAppNav, useAppState} from '../../_shared';
import {money0, type CrmState} from '../data';

const GO = [
  {id: 'pipeline', label: 'Go to Pipeline', icon: 'view_kanban'}, {id: 'contacts', label: 'Go to Contacts', icon: 'contacts'},
  {id: 'deals', label: 'Go to Deals', icon: 'sell'}, {id: 'reports', label: 'Go to Reports', icon: 'bar_chart'}, {id: 'tasks', label: 'Go to Tasks', icon: 'task_alt'},
];

/** Command palette in a pushed screen: closing it goes back, then the chosen command runs. */
export function Palette() {
  const nav = useAppNav();
  const [s] = useAppState<CrmState, CrmState>();
  // The command runs on the next tick, after the palette's own close (back) has been applied.
  const later = (fn: () => void) => () => { setTimeout(fn, 0); };
  const commands = [
    {id: 'new', label: 'New deal', group: 'Create', icon: 'add', run: later(() => nav.push({screen: 'newdeal', title: 'New deal'}))},
    ...GO.map((g) => ({id: g.id, label: g.label, group: 'Navigate', icon: g.icon, run: later(() => nav.select(g.id))})),
    ...s.deals.map((d) => ({id: d.id, label: `Open ${d.name}`, group: 'Deals', icon: 'sell', keywords: `${d.company} ${d.owner} ${money0(d.amount)}`,
      run: later(() => nav.push({screen: 'deal', params: {id: d.id}, title: d.name}))})),
  ];
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <CommandPalette open commands={commands} placeholder="Search deals and commands" onClose={nav.back} />
    </View>
  );
}
