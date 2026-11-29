import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Portfolio} from './screens/Portfolio';
import {Markets} from './screens/Markets';
import {Trade} from './screens/Trade';
import {Watchlist} from './screens/Watchlist';
import {Activity, OrderDetail} from './screens/Activity';
import {Instrument} from './screens/Instrument';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'portfolio', label: 'Portfolio', icon: 'pie_chart', screen: Portfolio},
  {id: 'markets', label: 'Markets', icon: 'show_chart', screen: Markets},
  {id: 'trade', label: 'Trade', icon: 'swap_horiz', screen: Trade, title: 'Simulated trade'},
  {id: 'watchlist', label: 'Watchlist', icon: 'star', screen: Watchlist},
  {id: 'activity', label: 'Activity', icon: 'history', screen: Activity},
];

/** Fictional investing demo. All data is simulated. Sections: Portfolio, Markets, Trade, Watchlist, Activity. Details: an instrument, an order. */
export function InvestingApp({width}: {width?: number}) {
  return <AppShell name="Candle Folio" sections={sections} screens={{instrument: Instrument, order: OrderDetail}} initialState={initialState} width={width} />;
}
