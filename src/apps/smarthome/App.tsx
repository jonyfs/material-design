import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Rooms, RoomDetail, DeviceDetail} from './screens/Rooms';
import {Devices} from './screens/Devices';
import {Scenes} from './screens/Scenes';
import {Automations, AutomationForm} from './screens/Automations';
import {Security} from './screens/Security';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'rooms', label: 'Rooms', icon: 'meeting_room', screen: Rooms},
  {id: 'devices', label: 'Devices', icon: 'devices_other', screen: Devices},
  {id: 'scenes', label: 'Scenes', icon: 'auto_awesome', screen: Scenes},
  {id: 'automations', label: 'Automations', icon: 'schedule', screen: Automations},
  {id: 'security', label: 'Security', icon: 'shield', screen: Security, badge: true},
];

/** Fictional smart-home controller. Sections: Rooms, Devices, Scenes, Automations, Security. Details: a room, a device, an automation. */
export function SmartHomeApp({width}: {width?: number}) {
  return <AppShell name="Hearth Hub" sections={sections} screens={{room: RoomDetail, device: DeviceDetail, automation: AutomationForm}} initialState={initialState} width={width} />;
}
