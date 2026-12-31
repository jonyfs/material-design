import LogicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export const L = unwrap<typeof LogicModule>(LogicModule);

export interface Dev { on: boolean; level: number; locked: boolean; temp: number; color: string }
export interface Auto { id: string; name: string; time: number; days: number[]; devices: string[]; enabled: boolean; scene?: string }

export interface S {
  devices: Record<string, Dev>;
  scene: string | null;
  /** The earlier state of the devices a scene changed. Cleared by any manual device change, so Undo only exists while the home still matches the scene. */
  prev: Record<string, Dev> | null;
  autos: Auto[];
  autoSeq: number;
  eventSeq: number;
  arm: 'off' | 'home' | 'away';
  arming: boolean;
  kind: string;
  removedAuto: Auto | null;
  /** Where `removedAuto` was, so Undo puts it back there. */
  removedAt: number;
  windowOpen: boolean;
  events: {id: string; title: string; time: string; status: 'done' | 'current' | 'error'}[];
}

export const initialState: S = {
  devices: L.initialDevices() as unknown as Record<string, Dev>,
  scene: null,
  prev: null,
  autos: [
    {id: 'au1', name: 'Wake up', time: 7 * 60, days: [1, 2, 3, 4, 5], devices: ['bedside', 'blinds', 'kettle'], enabled: true, scene: 'morning'},
    {id: 'au2', name: 'Evening lights', time: 18 * 60 + 30, days: [0, 1, 2, 3, 4, 5, 6], devices: ['lamp', 'ceiling'], enabled: true},
    {id: 'au3', name: 'Lights out', time: 23 * 60, days: [0, 1, 2, 3, 4, 5, 6], devices: ['lamp', 'ceiling', 'strip'], enabled: false, scene: 'night'},
  ],
  autoSeq: 3, eventSeq: 4,
  arm: 'home', arming: false, kind: 'All', removedAuto: null, removedAt: 0, windowOpen: true,
  events: [
    {id: 'e1', title: 'Front door locked', time: 'Today, 08:12', status: 'done'},
    {id: 'e2', title: 'Motion in hallway', time: 'Today, 07:48', status: 'current'},
    {id: 'e3', title: 'Back window opened', time: 'Yesterday, 22:05', status: 'error'},
    {id: 'e4', title: 'System armed, home mode', time: 'Yesterday, 22:00', status: 'done'},
  ],
};

export const KINDS = ['All', 'light', 'fan', 'plug', 'blinds', 'lock', 'thermostat'];
export const KIND_LABEL: Record<string, string> = {All: 'All', light: 'Lights', fan: 'Fans', plug: 'Plugs', blinds: 'Blinds', lock: 'Locks', thermostat: 'Climate'};
export const KIND_ICON: Record<string, string> = {light: 'lightbulb', fan: 'mode_fan', plug: 'power', blinds: 'blinds', lock: 'lock', thermostat: 'thermostat'};
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const SWATCHES = [{value: '#f5c542', name: 'Warm white'}, {value: '#ffffff', name: 'Daylight'}, {value: '#ff8a65', name: 'Sunset'}, {value: '#4fc3f7', name: 'Sky'}, {value: '#ba68c8', name: 'Violet'}];

/** Short state text for a device row: "On, 70 percent", "Locked", "21 degrees". */
export function stateText(kind: string, d: Dev): string {
  if (kind === 'lock') return d.locked ? 'Locked' : 'Unlocked';
  if (kind === 'thermostat') return `${d.on ? 'Heating to' : 'Off,'} ${d.temp} degrees`;
  if (kind === 'light' || kind === 'fan' || kind === 'blinds') return d.on ? `On, ${d.level} percent` : 'Off';
  return d.on ? 'On' : 'Off';
}
export const DEVICE_BY_ID = Object.fromEntries(L.DEVICE_LIST.map((d) => [d.id, d]));
export const isOn = (kind: string, d: Dev) => (kind === 'lock' ? d.locked : d.on);
