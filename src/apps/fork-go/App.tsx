import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Discover} from './screens/Discover';
import {Restaurant} from './screens/Restaurant';
import {Cart} from './screens/Cart';
import {Orders, OrderDetail} from './screens/Orders';
import {Account} from './screens/Account';
import {ItemDetail} from './screens/Item';
import {initialOrders, addresses, me} from './data';
import type {FgState} from './ui';

const sections: AppSection[] = [
  {id: 'discover', label: 'Discover', icon: 'explore', screen: Discover, title: 'Fork & Go'},
  {id: 'restaurant', label: 'Restaurant', icon: 'storefront', screen: Restaurant},
  {id: 'cart', label: 'Cart', icon: 'shopping_cart', screen: Cart, title: 'Your cart'},
  {id: 'orders', label: 'Orders', icon: 'receipt_long', screen: Orders},
  {id: 'account', label: 'Account', icon: 'person', screen: Account},
];

const initialState: FgState = {
  cart: [], placeId: 'cedar', mode: 'delivery', tipPct: 10, promo: '', promoInput: '', promoMsg: '', promoBad: false,
  address: addresses[0].line, leaveAtDoor: false, addressError: '',
  query: '', cuisines: [], veg: false, fast: false, promoBanner: true,
  favorites: [], menuTab: 'Mains', menuOpen: false,
  orders: initialOrders, ordersTab: 'past', toast: '', undo: null,
  ratings: {},
  displayName: me.name, nameDraft: me.name, nameError: '',
  payment: 'visa', notify: true, diet: [],
};

/** Fictional food ordering app. Sections: Discover, Restaurant, Cart, Orders, Account. Details: dish options, order tracking. */
export function ForkGoApp({width}: {width?: number}) {
  return <AppShell name="Fork & Go" sections={sections} screens={{item: ItemDetail, order: OrderDetail}} initialState={initialState} width={width} />;
}
