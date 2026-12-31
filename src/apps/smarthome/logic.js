/* Pure smart-home logic: device model, scenes, automation scheduling. Deterministic; no clock. */
const ROOMS = ['Living room', 'Kitchen', 'Bedroom', 'Hallway'];
const DEVICE_LIST = [
  {id: 'lamp', name: 'Floor lamp', room: 'Living room', kind: 'light'},
  {id: 'ceiling', name: 'Ceiling light', room: 'Living room', kind: 'light'},
  {id: 'fan', name: 'Ceiling fan', room: 'Living room', kind: 'fan'},
  {id: 'kettle', name: 'Smart plug, kettle', room: 'Kitchen', kind: 'plug'},
  {id: 'strip', name: 'Counter light strip', room: 'Kitchen', kind: 'light'},
  {id: 'bedside', name: 'Bedside lamp', room: 'Bedroom', kind: 'light'},
  {id: 'blinds', name: 'Blinds', room: 'Bedroom', kind: 'blinds'},
  {id: 'door', name: 'Front door lock', room: 'Hallway', kind: 'lock'},
  {id: 'thermo', name: 'Thermostat', room: 'Hallway', kind: 'thermostat'},
];

function initialDevices() {
  const d = {};
  for (const x of DEVICE_LIST) d[x.id] = {on: false, level: 60, locked: false, temp: 21, color: '#f5c542'};
  d.lamp = {...d.lamp, on: true, level: 70};
  d.fan = {...d.fan, on: true, level: 40};
  d.door = {...d.door, locked: true};
  d.thermo = {...d.thermo, on: true, temp: 21};
  return d;
}

const SCENES = [
  {id: 'morning', name: 'Good morning', icon: 'wb_sunny', changes: {bedside: {on: true, level: 40}, blinds: {on: true, level: 100}, kettle: {on: true}, thermo: {temp: 22}}},
  {id: 'movie', name: 'Movie night', icon: 'movie', changes: {lamp: {on: true, level: 15}, ceiling: {on: false}, fan: {on: false}, strip: {on: false}}},
  {id: 'away', name: 'Away', icon: 'luggage', changes: {lamp: {on: false}, ceiling: {on: false}, fan: {on: false}, kettle: {on: false}, strip: {on: false}, bedside: {on: false}, door: {locked: true}, thermo: {temp: 17}}},
  {id: 'night', name: 'Good night', icon: 'bedtime', changes: {lamp: {on: false}, ceiling: {on: false}, strip: {on: false}, bedside: {on: true, level: 10}, blinds: {on: false, level: 0}, door: {locked: true}, thermo: {temp: 19}}},
];

/** Returns a new device map; only devices named by the scene change, and only the fields the scene sets. */
function applyScene(devices, scene) {
  const next = {};
  for (const id of Object.keys(devices)) next[id] = {...devices[id], ...(scene.changes[id] || {})};
  return next;
}

function to24(hour, period) { return (hour % 12) + (period === 'PM' ? 12 : 0); }
function fmt(minutes) {
  const h = Math.floor(minutes / 60) % 24, m = minutes % 60;
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

/** Next firing of an automation. `dow` 0 = Sunday. dayOffset 0 means later today. */
function nextRun(a, dow, nowMin) {
  if (!a.days.length) return null;
  for (let off = 0; off < 8; off++) {
    if (!a.days.includes((dow + off) % 7)) continue;
    if (off === 0 && a.time < nowMin) continue;
    return {dayOffset: off, minutes: a.time};
  }
  return null;
}

/** Pairs of enabled automations that fire in the same minute, share a day and drive a common device. */
function conflicts(list) {
  const out = [];
  const on = list.filter((a) => a.enabled);
  for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) {
    const a = on[i], b = on[j];
    if (a.time === b.time && a.days.some((d) => b.days.includes(d)) && a.devices.some((d) => b.devices.includes(d))) out.push([a.id, b.id]);
  }
  return out;
}

function validateAutomation(a) {
  if (!String(a.name).trim()) return ['Name the automation.'];
  if (!a.days.length) return ['Pick at least one day.'];
  if (!a.devices.length) return ['Pick at least one device.'];
  return [];
}

function roomSummary(devices, room) {
  const list = DEVICE_LIST.filter((d) => d.room === room);
  return {total: list.length, on: list.filter((d) => devices[d.id].on || devices[d.id].locked && d.kind === 'lock').length};
}

/** The earlier state of just the devices `scene` changes; `existing` (from a chained scene) wins so Undo goes back to before the first scene. */
function sceneSnapshot(devices, scene, existing) {
  const snap = {...(existing || {})};
  for (const id of Object.keys(scene.changes)) if (!(id in snap) && devices[id]) snap[id] = {...devices[id]};
  return snap;
}
function restoreSnapshot(devices, snap) {
  const next = {...devices};
  for (const id of Object.keys(snap)) next[id] = {...snap[id]};
  return next;
}
/** Monotonic ids: the counter lives in state and only goes up, so a deleted id is never reused (Undo can bring it back). */
/** Puts a removed item back at its old place; a list that already holds it is returned as it is. */
function restoreAt(list, item, index) {
  if (list.some((x) => x.id === item.id)) return list;
  return [...list.slice(0, index), item, ...list.slice(index)];
}

function allocId(seq, prefix = 'au') { return {id: `${prefix}${seq + 1}`, seq: seq + 1}; }

module.exports = {restoreAt, sceneSnapshot, restoreSnapshot, allocId, ROOMS, DEVICE_LIST, SCENES, initialDevices, applyScene, to24, fmt, nextRun, conflicts, validateAutomation, roomSummary};
