import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Explore, NewTrip, Trips, TripDetail} from './screens/Plan';
import {Itinerary, Bookings, Wallet} from './screens/Manage';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'explore', label: 'Explore', icon: 'explore', screen: Explore},
  {id: 'trips', label: 'Trips', icon: 'luggage', screen: Trips},
  {id: 'itinerary', label: 'Itinerary', icon: 'event_note', screen: Itinerary},
  {id: 'bookings', label: 'Bookings', icon: 'confirmation_number', screen: Bookings},
  {id: 'wallet', label: 'Wallet', icon: 'account_balance_wallet', screen: Wallet},
];
const screens = {newtrip: NewTrip, trip: TripDetail};

/** Fictional trip planner. Sections: Explore, Trips, Itinerary, Bookings, Wallet. Details: plan a trip, trip. */
export function TravelApp({width}: {width?: number}) {
  return <AppShell name="Trip Loom" sections={sections} screens={screens} initialState={initialState} width={width} />;
}
