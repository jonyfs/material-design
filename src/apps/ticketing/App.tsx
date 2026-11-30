import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Explore} from './screens/Explore';
import {EventPage} from './screens/Event';
import {Tickets, TicketDetail} from './screens/Tickets';
import {Wallet} from './screens/Wallet';
import {Organizer, AttendeeDetail} from './screens/Organizer';
import {initialState} from './state';

const sections: AppSection[] = [
  {id: 'explore', label: 'Explore', icon: 'explore', screen: Explore},
  {id: 'event', label: 'Event', icon: 'confirmation_number', screen: EventPage, title: 'Event'},
  {id: 'tickets', label: 'Tickets', icon: 'local_activity', screen: Tickets},
  {id: 'wallet', label: 'Wallet', icon: 'account_balance_wallet', screen: Wallet},
  {id: 'organizer', label: 'Organizer', icon: 'admin_panel_settings', screen: Organizer},
];

/** Fictional event ticketing app. Sections: Explore, Event, Tickets, Wallet, Organizer. Details: ticket, attendee. */
export function GatePassApp({width}: {width?: number}) {
  return <AppShell name="Gate Pass" sections={sections} screens={{ticket: TicketDetail, attendee: AttendeeDetail}} initialState={initialState} width={width} />;
}
