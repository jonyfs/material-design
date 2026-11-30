import {fixtures as f} from '../_shared';
import logicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export interface Booking { id: string; space: string; day: string; start: number; end: number; status: 'active' | 'cancelled' }
export interface DayHours { open: boolean; intervals: {start: string; end: string}[] }
export interface Hours { open: number; close: number }
export const logic = unwrap<{
  overlaps(a: {start: number; end: number}, b: {start: number; end: number}): boolean;
  isFree(b: Booking[], space: string, day: string, start: number, end: number): boolean;
  cost(space: {rate: number; dayRate: number}, start: number, end: number, member: boolean): number;
  validateBooking(r: {start: number; end: number}, h: Hours | null): string | null;
  freeSlots(b: Booking[], space: string, day: string, h: Hours): number[];
  defaultHours(): DayHours[];
  clock(h: number): string;
  openOn(h: DayHours[], day: string): Hours | null;
}>(logicModule);

export interface Space { id: string; name: string; type: 'Desk' | 'Meeting room' | 'Private office'; rate: number; dayRate: number; seats: number; floor: number; quiet: boolean; bookable: boolean }
export const initialSpaces: Space[] = [
  {id: 's1', name: 'Window desk A', type: 'Desk', rate: 5, dayRate: 25, seats: 1, floor: 2, quiet: true, bookable: true},
  {id: 's2', name: 'Open bench', type: 'Desk', rate: 4, dayRate: 20, seats: 1, floor: 1, quiet: false, bookable: true},
  {id: 's3', name: 'Cedar room', type: 'Meeting room', rate: 18, dayRate: 100, seats: 8, floor: 2, quiet: false, bookable: true},
  {id: 's4', name: 'Atlas room', type: 'Meeting room', rate: 12, dayRate: 70, seats: 4, floor: 1, quiet: true, bookable: true},
  {id: 's5', name: 'Studio 3', type: 'Private office', rate: 30, dayRate: 150, seats: 3, floor: 3, quiet: true, bookable: true},
  {id: 's6', name: 'Corner desk B', type: 'Desk', rate: 6, dayRate: 30, seats: 1, floor: 3, quiet: true, bookable: true},
];
export const spaceById = (id: string) => initialSpaces.find((s) => s.id === id) ?? initialSpaces[0];
export const TYPES = ['Desk', 'Meeting room', 'Private office'];

export const today = f.daysFromAnchor(0).toISOString().slice(0, 10);
export const dayKey = (n: number) => f.daysFromAnchor(n).toISOString().slice(0, 10);
export const initialBookings: Booking[] = [
  {id: 'b1', space: 's1', day: dayKey(1), start: 9, end: 13, status: 'active'},
  {id: 'b2', space: 's3', day: dayKey(3), start: 14, end: 16, status: 'active'},
  {id: 'b3', space: 's2', day: dayKey(-4), start: 9, end: 17, status: 'active'},
  {id: 'b4', space: 's4', day: dayKey(-10), start: 10, end: 11, status: 'active'},
  {id: 'b5', space: 's5', day: dayKey(2), start: 10, end: 12, status: 'active'},
];

export const people = f.people(12, 'desk-hub-members').map((p, i) => ({...p, role: ['Member', 'Member', 'Admin', 'Guest'][i % 4], active: i % 5 !== 4, plan: i % 3 === 0 ? 'Flex' : 'Resident'}));
export const fmtH = (h: number) => `${Math.floor(h) % 12 || 12}:${h % 1 ? '30' : '00'} ${h < 12 ? 'AM' : 'PM'}`;
export const isoAt = (day: string, h: number) => `${day}T${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}:00.000Z`;
