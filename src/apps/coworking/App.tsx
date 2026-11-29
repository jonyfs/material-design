import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Spaces, SpaceDetail} from './screens/Spaces';
import {Book} from './screens/Book';
import {Mine, BookingDetail} from './screens/Mine';
import {Members} from './screens/Members';
import {Admin} from './screens/Admin';
import {initialState} from './state';

const sections: AppSection[] = [
  {id: 'spaces', label: 'Spaces', icon: 'meeting_room', screen: Spaces, fab: {icon: 'add', label: 'Book a space', onPress: (nav) => nav.select('book')}},
  {id: 'book', label: 'Book', icon: 'event_available', screen: Book, title: 'Book a space'},
  {id: 'mine', label: 'My Bookings', icon: 'bookmark', screen: Mine},
  {id: 'members', label: 'Members', icon: 'groups', screen: Members},
  {id: 'admin', label: 'Admin', icon: 'admin_panel_settings', screen: Admin},
];

/** Fictional coworking booking app. Sections: Spaces, Book, My Bookings, Members, Admin. Details: space, booking. */
export function DeskHubApp({width}: {width?: number}) {
  return <AppShell name="Desk Hub" sections={sections} screens={{space: SpaceDetail, booking: BookingDetail}} initialState={initialState} width={width} />;
}
