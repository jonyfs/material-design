import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Shipments, ShipmentDetail} from './screens/Shipments';
import {MapRoute} from './screens/MapRoute';
import {Fleet, VehicleDetail} from './screens/Fleet';
import {Analytics} from './screens/Analytics';
import {Exceptions} from './screens/Exceptions';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'shipments', label: 'Shipments', icon: 'inventory_2', screen: Shipments},
  {id: 'map', label: 'Map & Route', icon: 'route', screen: MapRoute, title: 'Map and route'},
  {id: 'fleet', label: 'Fleet', icon: 'local_shipping', screen: Fleet},
  {id: 'analytics', label: 'Analytics', icon: 'bar_chart', screen: Analytics},
  {id: 'exceptions', label: 'Exceptions', icon: 'warning', screen: Exceptions, badge: true},
];

/** Fictional logistics tracker. Sections: Shipments, Map & Route, Fleet, Analytics, Exceptions. Details: a shipment, a vehicle. */
export function LogisticsApp({width}: {width?: number}) {
  return <AppShell name="Route Radar" sections={sections} screens={{shipment: ShipmentDetail, vehicle: VehicleDetail}} initialState={initialState} width={width} />;
}
