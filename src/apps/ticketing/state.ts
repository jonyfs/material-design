import type {Toast} from './toast';
import {logic, type Promo, type Ticket} from './data';

export interface Checkout { open: boolean; step: number; name: string; email: string; card: string; cardValid: boolean; signature: string; typed: boolean; tried: boolean }
export interface GateState {
  selected: string; q: string; cat: string | null; view: 'list' | 'cal'; cart: Record<string, number>; promo: Promo | null; promoText: string; promoError: string | null;
  checkout: Checkout; holdEnd: number | null; tickets: Ticket[]; seq: number; toast: Toast | null;
  balance: number; topup: number; defaultCard: string; cards: {id: string; last4: string}[]; newCard: string; newCardValid: boolean; cardMsg: string | null;
  checkins: Record<string, boolean>; scanCode: string; scanMsg: string | null; menuFor: string | null;
}
export const emptyCheckout = (): Checkout => ({open: false, step: 0, name: '', email: '', card: '', cardValid: false, signature: '', typed: false, tried: false});
export const initialState: GateState = {
  selected: 'e1', q: '', cat: null, view: 'list', cart: {}, promo: null, promoText: '', promoError: null,
  checkout: emptyCheckout(), holdEnd: null, tickets: [{id: 't0', eventId: 'e2', tier: 'ga', code: logic.ticketCode('e2', 0), status: 'valid', paid: 27.5, holder: 'You', email: 'you@example.com'}], seq: 1, toast: null,
  balance: 60, topup: 20, defaultCard: 'c1', cards: [{id: 'c1', last4: '4242'}], newCard: '', newCardValid: false, cardMsg: null,
  checkins: {a1: true}, scanCode: '', scanMsg: null, menuFor: null,
};
