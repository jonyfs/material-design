const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('./logic');

test('to24 and fmt convert 12 hour clock values', () => {
  assert.equal(L.to24(12, 'AM'), 0);
  assert.equal(L.to24(12, 'PM'), 12);
  assert.equal(L.to24(7, 'PM'), 19);
  assert.equal(L.fmt(19 * 60 + 5), '7:05 PM');
  assert.equal(L.fmt(0), '12:00 AM');
});

test('applyScene sets on/level only for devices the scene names', () => {
  const devices = L.initialDevices();
  const scene = {id: 'x', name: 'X', changes: {lamp: {on: true, level: 30}, door: {locked: true}}};
  const next = L.applyScene(devices, scene);
  assert.equal(next.lamp.on, true);
  assert.equal(next.lamp.level, 30);
  assert.equal(next.door.locked, true);
  assert.equal(next.fan.on, devices.fan.on);
});

test('applyScene is pure', () => {
  const devices = L.initialDevices();
  const copy = JSON.stringify(devices);
  L.applyScene(devices, L.SCENES[0]);
  assert.equal(JSON.stringify(devices), copy);
});

test('nextRun: later today, tomorrow, and weekday skipping', () => {
  const a = {time: 18 * 60, days: [1, 2, 3, 4, 5]};
  assert.deepEqual(L.nextRun(a, 1, 9 * 60), {dayOffset: 0, minutes: 18 * 60});
  assert.deepEqual(L.nextRun(a, 1, 19 * 60), {dayOffset: 1, minutes: 18 * 60});
});

test('nextRun skips the weekend for a weekday automation', () => {
  const a = {time: 8 * 60, days: [1, 2, 3, 4, 5]};
  const r = L.nextRun(a, 5, 9 * 60);
  assert.equal(r.dayOffset, 3);
});

test('nextRun returns null with no days', () => {
  assert.equal(L.nextRun({time: 60, days: []}, 1, 0), null);
});

test('conflicts: same minute and an overlapping device', () => {
  const a = {id: 'a', time: 600, days: [1], devices: ['lamp'], enabled: true};
  const b = {id: 'b', time: 600, days: [1, 2], devices: ['lamp', 'fan'], enabled: true};
  const c = {id: 'c', time: 600, days: [3], devices: ['lamp'], enabled: true};
  assert.deepEqual(L.conflicts([a, b, c]).map((p) => p.join('+')), ['a+b']);
  assert.deepEqual(L.conflicts([a, {...b, enabled: false}]), []);
});

test('validateAutomation requires a name and a day and a device', () => {
  assert.deepEqual(L.validateAutomation({name: '', days: [1], devices: ['lamp']}), ['Name the automation.']);
  assert.deepEqual(L.validateAutomation({name: 'Wake', days: [], devices: ['lamp']}), ['Pick at least one day.']);
  assert.deepEqual(L.validateAutomation({name: 'Wake', days: [1], devices: []}), ['Pick at least one device.']);
  assert.deepEqual(L.validateAutomation({name: 'Wake', days: [1], devices: ['lamp']}), []);
});

test('roomSummary counts devices on', () => {
  const d = L.initialDevices();
  const s = L.roomSummary(d, 'Living room');
  assert.equal(s.total, L.DEVICE_LIST.filter((x) => x.room === 'Living room').length);
  assert.ok(s.on <= s.total);
});

test('sceneSnapshot keeps only the devices the scene changes, and restore touches only those', () => {
  const devices = L.initialDevices();
  const scene = {id: 'x', name: 'X', changes: {lamp: {on: false}, door: {locked: true}}};
  const snap = L.sceneSnapshot(devices, scene, null);
  assert.deepEqual(Object.keys(snap).sort(), ['door', 'lamp']);
  const applied = L.applyScene(devices, scene);
  const manual = {...applied, fan: {...applied.fan, on: false}};
  const back = L.restoreSnapshot(manual, snap);
  assert.equal(back.lamp.on, devices.lamp.on);
  assert.equal(back.fan.on, false);
});

test('sceneSnapshot keeps the earliest state when scenes are chained', () => {
  const devices = L.initialDevices();
  const a = {id: 'a', changes: {lamp: {on: false}}};
  const b = {id: 'b', changes: {lamp: {level: 10}, fan: {on: false}}};
  const s1 = L.sceneSnapshot(devices, a, null);
  const s2 = L.sceneSnapshot(L.applyScene(devices, a), b, s1);
  assert.equal(s2.lamp.on, true);
  assert.ok(s2.fan);
});

test('allocId never reuses an id: create, delete the highest, create, undo the delete', () => {
  let seq = 3;
  let autos = [{id: 'au1'}, {id: 'au2'}, {id: 'au3'}];
  const removed = autos.pop();
  let r = L.allocId(seq); seq = r.seq; autos.push({id: r.id});
  assert.notEqual(r.id, removed.id);
  autos.push(removed);
  assert.equal(new Set(autos.map((a) => a.id)).size, autos.length);
  assert.equal(L.allocId(seq).id, 'au5');
});

test('allocId keeps counting past ids the list already holds', () => {
  assert.equal(L.allocId(0).id, 'au1');
  assert.equal(L.allocId(7).seq, 8);
});

test('event ids from the same counter never repeat when the list is capped', () => {
  let seq = 0; const ids = [];
  for (let i = 0; i < 12; i++) { const r = L.allocId(seq, 'ev'); seq = r.seq; ids.push(r.id); }
  assert.equal(new Set(ids).size, 12);
  assert.ok(ids[0].startsWith('ev'));
});

test('restoreAt puts a removed item back where it was, once', () => {
  const a = {id: 'a'}, b = {id: 'b'}, c = {id: 'c'};
  assert.deepEqual(L.restoreAt([a, c], b, 1), [a, b, c]);
  assert.deepEqual(L.restoreAt([b, c], a, 0), [a, b, c]);
  assert.deepEqual(L.restoreAt([a], c, 5), [a, c], 'an index past the end appends');
  assert.deepEqual(L.restoreAt([a, b], b, 0), [a, b], 'an item already there is not added twice');
});
