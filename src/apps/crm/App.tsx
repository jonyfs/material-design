import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Pipeline} from './screens/Pipeline';
import {Contacts, ContactDetail, NewContact} from './screens/Contacts';
import {Deals, NewDeal} from './screens/Deals';
import {Reports} from './screens/Reports';
import {Tasks} from './screens/Tasks';
import {DealDetail} from './screens/DealDetail';
import {Palette} from './screens/Palette';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'pipeline', label: 'Pipeline', icon: 'view_kanban', screen: Pipeline,
    fab: {icon: 'add', label: 'New deal', onPress: (nav) => nav.push({screen: 'newdeal', title: 'New deal'})},
    actions: [{icon: 'search', label: 'Search and commands', onPress: (nav) => nav.push({screen: 'palette', title: 'Search'})}]},
  {id: 'contacts', label: 'Contacts', icon: 'contacts', screen: Contacts,
    actions: [{icon: 'person_add', label: 'New contact', onPress: (nav) => nav.push({screen: 'newcontact', title: 'New contact'})}]},
  {id: 'deals', label: 'Deals', icon: 'sell', screen: Deals},
  {id: 'reports', label: 'Reports', icon: 'bar_chart', screen: Reports},
  {id: 'tasks', label: 'Tasks', icon: 'task_alt', screen: Tasks},
];

const screens = {deal: DealDetail, contact: ContactDetail, newdeal: NewDeal, newcontact: NewContact, palette: Palette};

/** Fictional CRM. Sections: Pipeline, Contacts, Deals, Reports, Tasks. Details: deal, contact, forms and a command palette. */
export function CrmApp({width}: {width?: number}) {
  return <AppShell name="Deal Desk" sections={sections} screens={screens} initialState={initialState} width={width} />;
}
