import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Home} from './screens/Home';
import {Book} from './screens/Book';
import {Visits} from './screens/Visits';
import {VisitDetail} from './screens/VisitDetail';
import {Records, RecordDetail} from './screens/Records';
import {Messages, Thread} from './screens/Messages';
import {initialState} from './state';

const sections: AppSection[] = [
  {id: 'home', label: 'Home', icon: 'home', screen: Home},
  {id: 'book', label: 'Book a Visit', icon: 'event_available', screen: Book, title: 'Book a visit'},
  {id: 'visits', label: 'Visits', icon: 'calendar_month', screen: Visits},
  {id: 'records', label: 'Records', icon: 'folder_shared', screen: Records},
  {id: 'messages', label: 'Messages', icon: 'chat', screen: Messages, badge: 1},
];

/** Fictional telehealth app. Sections: Home, Book a Visit, Visits, Records, Messages. Details: visit, record, thread. */
export function ClinicLinkApp({width}: {width?: number}) {
  return <AppShell name="Clinic Link" sections={sections} screens={{visit: VisitDetail, record: RecordDetail, thread: Thread}} initialState={initialState} width={width} />;
}
