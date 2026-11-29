import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Overview} from './screens/Overview';
import {Usage} from './screens/Usage';
import {Devices} from './screens/Devices';
import {DeviceDetail} from './screens/DeviceDetail';
import {Costs} from './screens/Costs';
import {Alerts, AlertDetail} from './screens/Alerts';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'overview', label: 'Overview', icon: 'bolt', screen: Overview, actions: [{icon: 'notifications', label: 'Open alerts', onPress: (nav) => nav.select('alerts')}]},
  {id: 'usage', label: 'Usage', icon: 'monitoring', screen: Usage},
  {id: 'devices', label: 'Devices', icon: 'devices', screen: Devices},
  {id: 'costs', label: 'Costs', icon: 'payments', screen: Costs},
  {id: 'alerts', label: 'Alerts', icon: 'notifications', screen: Alerts, badge: true},
];

/** Fictional household energy dashboard. Sections: Overview, Usage, Devices, Costs, Alerts. Details: a device, an alert. */
export function EnergyApp({width}: {width?: number}) {
  return <AppShell name="Watt Watch" sections={sections} screens={{device: DeviceDetail, alert: AlertDetail}} initialState={initialState} width={width} />;
}
