import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Search} from './screens/Search';
import {ListingScreen} from './screens/Listing';
import {Saved, Tours, TourBook, Apply, Mortgage} from './screens/Rest';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'search', label: 'Search', icon: 'search', screen: Search},
  {id: 'listing', label: 'Listing', icon: 'home', screen: ListingScreen},
  {id: 'saved', label: 'Saved', icon: 'favorite', screen: Saved},
  {id: 'tours', label: 'Tours', icon: 'event', screen: Tours},
  {id: 'mortgage', label: 'Loan', title: 'Mortgage', icon: 'calculate', screen: Mortgage},
];
const screens = {tour: TourBook, apply: Apply};

/** Fictional real-estate app. Sections: Search, Listing, Saved, Tours, Mortgage. Details: book a tour, apply. */
export function HomesApp({width}: {width?: number}) {
  return <AppShell name="Home Finder" sections={sections} screens={screens} initialState={initialState} width={width} />;
}
