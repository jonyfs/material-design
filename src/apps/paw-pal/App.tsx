import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Pets, PetDetail, AddPet} from './screens/Pets';
import {Care, AddTask} from './screens/Care';
import {Vet, Book} from './screens/Vet';
import {Shop, ProductDetail} from './screens/Shop';
import {Community} from './screens/Community';
import {initialPets, initialTasks, initialVisits, initialPosts, SWATCHES} from './data';
import type {PawState} from './ui';

const sections: AppSection[] = [
  {id: 'pets', label: 'Pets', icon: 'pets', screen: Pets, title: 'Paw Pal', fab: {icon: 'add', label: 'Add pet', onPress: (nav) => nav.push({screen: 'addpet', title: 'New pet'})}},
  {id: 'care', label: 'Care Schedule', icon: 'event_available', screen: Care, title: 'Care schedule', fab: {icon: 'add_task', label: 'Add task', onPress: (nav) => nav.push({screen: 'task', title: 'New task'})}},
  {id: 'vet', label: 'Vet Visits', icon: 'medical_services', screen: Vet, title: 'Vet visits'},
  {id: 'shop', label: 'Shop', icon: 'storefront', screen: Shop},
  {id: 'community', label: 'Community', icon: 'forum', screen: Community, badge: true},
];

const initialState: PawState = {
  pets: initialPets, tasks: initialTasks, done: {'t1@0': true, 't2@0': true}, careDay: '0', carePet: 'all',
  visits: initialVisits, visitsTab: 'upcoming', files: [], fileCursor: 0,
  book: {petId: 'biscuit', services: [], staff: null, day: '1', time: '', error: ''},
  taskDraft: {title: '', petId: 'biscuit', time: '08:00', every: '1', error: ''},
  petDraft: {name: '', species: 'Dog', color: SWATCHES[0].value, months: '', error: ''},
  cart: [], cartOpen: false, promo: '', promoInput: '', promoMsg: '', promoBad: false, shopCat: 'All', shopQuery: '',
  posts: initialPosts, postText: '', postError: '', topic: 'All', guideBanner: true,
  toast: '',
};

const screens = {pet: PetDetail, addpet: AddPet, task: AddTask, book: Book, product: ProductDetail};

/** Fictional pet care app. Sections: Pets, Care Schedule, Vet Visits, Shop, Community. Details: pet, new pet, new task, booking, product. */
export function PawPalApp({width}: {width?: number}) {
  return <AppShell name="Paw Pal" sections={sections} screens={screens} initialState={initialState} width={width} />;
}
