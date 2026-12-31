import React from 'react';
import {useAppState} from '../_shared';
import LogicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export const L = unwrap<typeof LogicModule>(LogicModule);

export type Range = 'day' | 'week' | 'month';
export interface Device { id: string; name: string; room: string; category: string; watts: number; on: boolean; peak: number[] }

export interface S {
  range: Range;
  hidden: string[];
  on: Record<string, boolean>;
  rooms: Record<string, string>;
  plan: 'tou' | 'flat';
  budget: number;
  budgetText: string;
  hours: [number, number];
  billDate: string;
  alertsOn: boolean;
  threshold: number;
  read: string[];
  dismissed: string[];
  alertFilter: 'all' | 'unread';
  room: string;
  undo: {id: string; name: string} | null;
  confirmOff: string | null;
  bannerOpen: boolean;
}

export const initialState: S = {
  range: 'day', hidden: [], on: Object.fromEntries(L.DEVICES.map((d) => [d.id, true])), rooms: Object.fromEntries(L.DEVICES.map((d) => [d.id, d.room])), plan: 'tou', budget: 150, budgetText: '150',
  hours: [17, 21], billDate: '2026-06-30', alertsOn: true, threshold: 3, read: [], dismissed: [], alertFilter: 'all', room: 'All', undo: null,
  confirmOff: null, bannerOpen: true,
};

export const ROOMS = ['All', ...Array.from(new Set(L.DEVICES.map((d) => d.room)))];
export const HOURS = Array.from({length: 24}, (_, h) => `${String(h).padStart(2, '0')}:00`);

export function useDevices(): Device[] {
  const [on] = useAppState<S, Record<string, boolean>>((s) => s.on);
  const [rooms] = useAppState<S, Record<string, string>>((s) => s.rooms);
  return React.useMemo(() => L.DEVICES.map((d) => ({...d, on: on[d.id], room: rooms[d.id]})), [on, rooms]);
}

/** Everything the screens derive from the devices and the plan, computed once per change. */
export function useEnergy() {
  const devices = useDevices();
  const [plan] = useAppState<S, S['plan']>((s) => s.plan);
  return React.useMemo(() => {
    const today = L.hourlyKwh(devices, 0);
    const past = Array.from({length: 14}, (_, i) => L.hourlyKwh(devices, -(14 - i)));
    const sofar: number[] = L.untilNow(today);
    const todayCost = L.costOf(sofar, plan);
    const monthSpent = L.r2(past.reduce((s, d) => s + L.costOf(d, plan), 0) + todayCost);
    const avgDay = L.r2(past.reduce((s, d) => s + L.costOf(d, plan), 0) / past.length);
    const peak = L.forecastPeak(today);
    return {devices, plan, today, sofar, todayKwh: L.r2(L.sum(sofar)), todayCost, monthSpent, avgDay, peakHour: peak.hour, peakKw: peak.kw, nowKw: today[L.NOW_HOUR]};
  }, [devices, plan]);
}

export interface Alert { id: string; title: string; body: string; when: string; level: 'info' | 'warning' | 'error'; device?: string }
export const ALERTS: Alert[] = [
  {id: 'a1', title: 'Evening peak is expensive', body: 'Between 17:00 and 21:00 the time-of-use plan charges $0.34 per kWh. Moving the dishwasher after 22:00 saves about $0.60 per cycle.', when: 'Today, 07:10', level: 'warning', device: 'd3'},
  {id: 'a2', title: 'Heat pump ran long', body: 'The heat pump ran 6 hours without a break yesterday. Check the filter and the target temperature.', when: 'Yesterday, 21:40', level: 'error', device: 'd1'},
  {id: 'a3', title: 'Window cooler left on', body: 'The window cooler was on while the bedroom was empty for 3 hours.', when: 'Yesterday, 14:05', level: 'warning', device: 'd2'},
  {id: 'a4', title: 'Weekly summary ready', body: 'Usage was 8 percent lower than the week before. Lighting saved the most.', when: '3 days ago', level: 'info'},
  {id: 'a5', title: 'Tariff window changed', body: 'Off-peak now starts at 22:00 and ends at 06:00 on weekdays.', when: '5 days ago', level: 'info'},
];

/** Static alerts plus one derived from the load threshold: the forecast peak against the slider. */
export function useAlerts(): Alert[] {
  const e = useEnergy();
  const [s] = useAppState<S>();
  return React.useMemo(() => {
    /* The evening-peak alert is about the time-of-use price: the flat plan has none. */
    const list = ALERTS.filter((a) => a.id !== 'a1' || s.plan === 'tou');
    if (s.alertsOn && e.peakKw > s.threshold) {
      list.unshift({id: 'a-load', title: `Forecast load above ${s.threshold.toFixed(1)} kW`, body: `The load is forecast to reach ${e.peakKw.toFixed(2)} kW at ${HOURS[e.peakHour]}. Raise the threshold on the Alerts screen or move heavy devices off that hour.`, when: 'Today, forecast', level: 'warning'});
    }
    return list;
  }, [s.alertsOn, s.plan, s.threshold, e.peakKw, e.peakHour]);
}
