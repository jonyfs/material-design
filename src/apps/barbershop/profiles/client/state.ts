import React from 'react';
import {useAppState} from '../../../_shared';
import type {Hold} from '../../features/engine/queries';
import type {QuoteItem} from '../../features/engine/ui-core';
import bookModel from './booking/bookModel';

/** A message that belongs to one screen and, optionally, to one reversible action. */
export interface Toast { screen: string; msg: string; undo?: {kind: 'cancel' | 'book'; id: string} | OfferUndo }

/** What accepting a waitlist offer changed: the booking made, the entry removed and, if it was reset, the wizard. */
export interface OfferUndo { kind: 'offer'; id: string; entry: WaitEntry; index: number; book?: {before: BookState; after: BookState} | undefined }

/** A visit made in this session. It looks like an engine appointment so every screen reads one shape. */
export interface SessionBooking {
  id: string; membershipId: string; chairId: string; startMs: number; endMs: number; status: 'confirmed'; totalCents: number; depositCents: number;
  policyVersion: number; customerId: string; items: QuoteItem[]; pending: boolean; discountReason: string | null;
}
export interface WaitEntry { id: string; serviceIds: string[]; membershipId: string | null; fromDay: string; toDay: string; createdAtMs: number; position: number }
export interface Offer { entryId: string; membershipId: string; startMs: number; endMs: number; windowMin: number; startedAt: number; /** Set when the client pressed accept and the time was no longer free. */ taken?: boolean }
export type Phase = 'edit' | 'confirming' | 'done' | 'taken';
export interface BookState {
  step: number; serviceIds: string[]; /** `null` = anyone. */ barberId: string | null; day: string | null;
  slot: {membershipId: string; startMs: number} | null; /** Epoch ms the 5 minute hold ends, set by the press that enters the review step. */ holdEndsAt: number | null;
  phase: Phase; bookingId: string | null; anyBarber: boolean; message: string | null; /** The waitlist entry joined for the taken time. The client is on the list only while `waitlist` still holds it. */ waitlistEntryId: string | null;
}

/** What the client changes in a session. The dataset itself never changes (queries memoise on it): this is the overlay. */
export interface ClientState {
  /** Appointment ids the client cancelled in this session (engine and session bookings). */
  cancelled: string[];
  toast: Toast | null;
  prefs: {reminders: boolean; offers: boolean; news: boolean};
  /** Membership id of the favourite barber, `null` = the dataset's. */
  favourite: string | null;
  filter: 'all' | 'reminder' | 'offer' | 'fee';
  mine: SessionBooking[];
  /** Times other clients took while this client was deciding: they block the slot like a booking. */
  rivals: Hold[];
  /** The scripted rival already struck once (story control `contested`). */
  rivalUsed: boolean;
  waitlist: WaitEntry[];
  offer: Offer | null;
  joinedPlan: string | null;
  tab: 'upcoming' | 'past' | 'waitlist';
  seq: number;
  book: BookState;
}
export const initialBook: BookState = {step: 0, serviceIds: [], barberId: null, day: null, slot: null, holdEndsAt: null, phase: 'edit', bookingId: null, anyBarber: true, message: null, waitlistEntryId: null};
export const initialClientState: ClientState = {
  cancelled: [], toast: null, prefs: {reminders: true, offers: true, news: false}, favourite: null, filter: 'all',
  mine: [], rivals: [], rivalUsed: false, waitlist: [], offer: null, joinedPlan: null, tab: 'upcoming', seq: 0, book: initialBook,
};

/** The toast of `screen` only; it is dropped when that screen unmounts, so an old Undo never lingers. */
export function useToast(screen: string) {
  const [t, set, store] = useAppState<ClientState, Toast | null>((s) => s.toast);
  React.useEffect(() => () => { if (store.getState().toast?.screen === screen) store.setState({toast: null}); }, [store, screen]);
  return {toast: t && t.screen === screen ? t : null, clear: () => set({toast: null})};
}

/** Reverts exactly the action of the current toast: a cancellation is undone, a booking is removed, an accepted offer is given back. */
export function undoToast(s: ClientState, set: (p: Partial<ClientState>) => void) {
  const u = s.toast?.undo;
  if (!u) return set({toast: null});
  if (u.kind === 'offer') set({...bookModel.undoOffer(s, u), toast: null});
  else if (u.kind === 'cancel') set({cancelled: s.cancelled.filter((id) => id !== u.id), toast: null});
  else set({mine: s.mine.filter((b) => b.id !== u.id), book: {...s.book, phase: 'edit', step: 0, slot: null, bookingId: null, waitlistEntryId: null}, toast: null});
}
