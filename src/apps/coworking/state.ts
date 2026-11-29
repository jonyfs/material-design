import {initialBookings, initialSpaces, logic, dayKey, type Booking, type DayHours, type Space} from './data';

export interface DeskState {
  spaces: Space[]; hours: DayHours[]; member: boolean; bookings: Booking[]; seq: number;
  filterType: string; quietOnly: boolean; filterOpen: boolean;
  book: {space: string; day: string; start: number; end: number; picker: 'start' | 'end' | null; error: string | null};
  bTab: string; aTab: string; snack: string | null; undoId: string | null; tip: boolean;
  membersState: Record<string, boolean>; page: number; invite: boolean; inviteEmail: string; inviteRole: string; inviteError: string | null; extra: {name: string; email: string; role: string}[];
}
export const initialState: DeskState = {
  spaces: initialSpaces, hours: logic.defaultHours(), member: true, bookings: initialBookings, seq: 10,
  filterType: 'all', quietOnly: false, filterOpen: false,
  book: {space: 's1', day: dayKey(1), start: 14, end: 16, picker: null, error: null},
  bTab: 'up', aTab: 'hours', snack: null, undoId: null, tip: false,
  membersState: {}, page: 1, invite: false, inviteEmail: '', inviteRole: 'Member', inviteError: null, extra: [],
};
