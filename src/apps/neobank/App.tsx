import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Home} from './screens/Home';
import {Cards} from './screens/Cards';
import {Pay} from './screens/Pay';
import {Insights} from './screens/Insights';
import {Profile} from './screens/Profile';
import {TransactionDetail} from './screens/Transaction';

const sections: AppSection[] = [
  {id: 'home', label: 'Home', icon: 'home', screen: Home, actions: [{icon: 'notifications', label: 'Notifications'}]},
  {id: 'cards', label: 'Cards', icon: 'credit_card', screen: Cards},
  {id: 'pay', label: 'Pay', icon: 'send', screen: Pay, title: 'Send money'},
  {id: 'insights', label: 'Insights', icon: 'pie_chart', screen: Insights, badge: true},
  {id: 'profile', label: 'Profile', icon: 'person', screen: Profile},
];

const initialState = {
  frozen: {} as Record<string, boolean>, online: true, contactless: true,
  payee: '', amount: '', speed: 'standard', sent: false,
  range: 'month', alerts: true, biometrics: false,
};

/** Fictional neobank. Sections: Home, Cards, Pay, Insights, Profile. Detail: a transaction. */
export function NeobankApp({width}: {width?: number}) {
  return <AppShell name="Lumen Bank" sections={sections} screens={{transaction: TransactionDetail}} initialState={initialState} width={width} />;
}
