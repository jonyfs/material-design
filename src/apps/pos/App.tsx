import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Floor, TableDetail, Orders, OrderDetail} from './screens/Service';
import {MenuScreen, Kitchen, Reports} from './screens/Back';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'floor', label: 'Floor', icon: 'table_restaurant', screen: Floor},
  {id: 'orders', label: 'Orders', icon: 'receipt_long', screen: Orders},
  {id: 'menu', label: 'Menu', icon: 'restaurant_menu', screen: MenuScreen},
  {id: 'kitchen', label: 'Kitchen', icon: 'skillet', screen: Kitchen},
  {id: 'reports', label: 'Reports', icon: 'bar_chart', screen: Reports},
];
const screens = {table: TableDetail, order: OrderDetail};

/** Fictional restaurant point of sale. Sections: Floor, Orders, Menu, Kitchen, Reports. Details: table and order. */
export function PosApp({width}: {width?: number}) {
  return <AppShell name="Table Top" sections={sections} screens={screens} initialState={initialState} width={width} />;
}
