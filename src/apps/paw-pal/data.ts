import LogicModule from './logic';
import {fixtures as f} from '../_shared';

export interface Vaccine { name: string; last: number; interval: number }
export interface Pet { id: string; name: string; species: string; breed: string; months: number; kg: number; color: string; shape: string; vaccines: Vaccine[]; history: {day: number; title: string; body: string}[] }
export interface Task { id: string; petId: string; title: string; time: string; start: number; every: number }
export interface Visit { id: string; petId: string; day: number; time: string; minutes: number; services: string[]; staffId: string; status: 'scheduled' | 'confirmed' | 'done' | 'cancelled' }
export interface Product { id: string; name: string; blurb: string; price: number; category: string; pet: string; rating: number }
export interface CartLine { id: string; name: string; price: number; qty: number }
export interface Post { id: string; author: string; topic: string; text: string; day: number; likes: number; liked: boolean; replies: number }

const L = ((LogicModule as {default?: unknown}).default ?? LogicModule) as {
  occursOn(t: {start: number; every: number}, day: number): boolean;
  tasksOn(tasks: Task[], day: number, done: Record<string, boolean>): (Task & {done: boolean})[];
  toggleDone(done: Record<string, boolean>, id: string, day: number): Record<string, boolean>;
  vaccineStatus(last: number, interval: number, today: number): {due: number; status: 'ok' | 'soon' | 'overdue'; daysLeft: number};
  freeSlots(booked: {day: number; time: string}[], day: number, nowHour: number): string[];
  shopTotals(cart: {price: number; qty: number}[], code: string): {subtotal: number; shipping: number; discount: number; total: number};
  checkUpload(file: {name: string; size: number}, maxMB: number): string | null;
  ageLabel(months: number): string;
  applyCode(current: string, input: string): {code: string; ok: boolean; message: string};
  CODES: Record<string, number>;
};
export const {occursOn, tasksOn, toggleDone, vaccineStatus, freeSlots, shopTotals, checkUpload, ageLabel, applyCode, CODES} = L;

export const SWATCHES = [
  {value: '#6750A4', name: 'Violet'}, {value: '#00796B', name: 'Teal'}, {value: '#B26A00', name: 'Amber'},
  {value: '#C2185B', name: 'Berry'}, {value: '#1565C0', name: 'Blue'},
];
export const SPECIES = ['Dog', 'Cat', 'Rabbit', 'Bird'];

export const initialPets: Pet[] = [
  {id: 'biscuit', name: 'Biscuit', species: 'Dog', breed: 'Beagle mix', months: 38, kg: 14.2, color: '#B26A00', shape: 'cookie9',
    vaccines: [{name: 'Rabies', last: -330, interval: 365}, {name: 'Distemper', last: -120, interval: 365}, {name: 'Kennel cough', last: -400, interval: 365}],
    history: [{day: -330, title: 'Rabies booster', body: 'Routine, no reaction.'}, {day: -120, title: 'Distemper booster', body: 'Weight 14.0 kg.'}, {day: -20, title: 'Nail trim', body: 'Quick visit.'}]},
  {id: 'mochi', name: 'Mochi', species: 'Cat', breed: 'Domestic shorthair', months: 14, kg: 4.1, color: '#6750A4', shape: 'clover4',
    vaccines: [{name: 'Feline core', last: -60, interval: 365}, {name: 'Rabies', last: -60, interval: 365}],
    history: [{day: -60, title: 'Annual check-up', body: 'Healthy, teeth look good.'}]},
  {id: 'pip', name: 'Pip', species: 'Rabbit', breed: 'Dutch', months: 7, kg: 1.3, color: '#00796B', shape: 'puffy',
    vaccines: [{name: 'Myxomatosis', last: -200, interval: 180}],
    history: [{day: -200, title: 'First vaccination', body: 'Booked the next one in 6 months.'}]},
];

export const initialTasks: Task[] = [
  {id: 't1', petId: 'biscuit', title: 'Morning walk', time: '07:30', start: -30, every: 1},
  {id: 't2', petId: 'mochi', title: 'Breakfast', time: '08:00', start: -30, every: 1},
  {id: 't3', petId: 'pip', title: 'Fresh hay and water', time: '08:15', start: -30, every: 1},
  {id: 't4', petId: 'biscuit', title: 'Flea treatment', time: '12:00', start: -14, every: 30},
  {id: 't5', petId: 'mochi', title: 'Brush coat', time: '18:00', start: -1, every: 2},
  {id: 't6', petId: 'biscuit', title: 'Dinner', time: '18:30', start: -30, every: 1},
];

export const SERVICES = [
  {id: 'checkup', name: 'Check-up', minutes: 30, price: 45, description: 'Nose to tail exam'},
  {id: 'vaccine', name: 'Vaccination', minutes: 20, price: 35},
  {id: 'dental', name: 'Dental clean', minutes: 60, price: 120, priceFrom: true},
  {id: 'nails', name: 'Nail trim', minutes: 15, price: 15},
  {id: 'groom', name: 'Grooming', minutes: 60, price: 65, priceFrom: true},
];
const names = f.people(3, 'paw-vets');
export const STAFF = [
  {id: 'v1', name: names[0].name, role: 'Veterinarian'},
  {id: 'v2', name: names[1].name, role: 'Veterinarian'},
  {id: 'v3', name: names[2].name, role: 'Groomer', unavailable: 'Back Monday'},
];
export const initialVisits: Visit[] = [
  {id: 'vis1', petId: 'biscuit', day: 4, time: '10:00', minutes: 20, services: ['Vaccination'], staffId: 'v1', status: 'confirmed'},
  {id: 'vis2', petId: 'mochi', day: 9, time: '14:30', minutes: 30, services: ['Check-up'], staffId: 'v2', status: 'scheduled'},
  {id: 'vis3', petId: 'biscuit', day: -20, time: '11:00', minutes: 15, services: ['Nail trim'], staffId: 'v3', status: 'done'},
];

export const CATEGORIES = ['Food', 'Toys', 'Care'];
export const products: Product[] = [
  {id: 'pr1', name: 'Grain-free kibble, 2 kg', blurb: 'Chicken and sweet potato.', price: 24.5, category: 'Food', pet: 'Dog', rating: 4},
  {id: 'pr2', name: 'Salmon pate, 12 cans', blurb: 'Soft, for adult cats.', price: 18, category: 'Food', pet: 'Cat', rating: 5},
  {id: 'pr3', name: 'Timothy hay, 1 kg', blurb: 'Fresh cut, dust free.', price: 9.5, category: 'Food', pet: 'Rabbit', rating: 4},
  {id: 'pr4', name: 'Rope tug toy', blurb: 'Cotton rope, washable.', price: 7.9, category: 'Toys', pet: 'Dog', rating: 4},
  {id: 'pr5', name: 'Feather wand', blurb: 'Refillable, with bell.', price: 6.4, category: 'Toys', pet: 'Cat', rating: 5},
  {id: 'pr6', name: 'Willow chew ring', blurb: 'Untreated and safe to gnaw.', price: 5.2, category: 'Toys', pet: 'Rabbit', rating: 4},
  {id: 'pr7', name: 'Gentle oat shampoo', blurb: 'For sensitive skin.', price: 12.8, category: 'Care', pet: 'Dog', rating: 4},
  {id: 'pr8', name: 'Slicker brush', blurb: 'Removes loose fur fast.', price: 11.6, category: 'Care', pet: 'Cat', rating: 3},
];

const who = f.people(5, 'paw-community');
export const initialPosts: Post[] = [
  {id: 'po1', author: who[0].name, topic: 'Dogs', text: 'Our beagle finally learned to wait at the door. Treats and patience, mostly treats.', day: 0, likes: 12, liked: false, replies: 3},
  {id: 'po2', author: who[1].name, topic: 'Cats', text: 'Any tips for a cat who refuses the new food? Mixing it slowly has not worked yet.', day: -1, likes: 5, liked: false, replies: 8},
  {id: 'po3', author: who[2].name, topic: 'Rabbits', text: 'Reminder: rabbits need hay all day, every day. A third of the diet is not enough.', day: -2, likes: 21, liked: true, replies: 2},
  {id: 'po4', author: who[3].name, topic: 'Dogs', text: 'Park meetup this Saturday at 10:00 by the pond. All sizes welcome, bring water.', day: -3, likes: 9, liked: false, replies: 6},
];
export const TOPICS = ['Dogs', 'Cats', 'Rabbits'];
export const me = f.person('paw-pal-me');
export const dayLabel = (n: number) => f.formatDay(f.daysFromAnchor(n));
export const isoOf = (n: number, time: string) => `${f.daysFromAnchor(n).toISOString().slice(0, 10)}T${time}:00Z`;
export const money = (v: number) => f.money(v);
export const SAMPLE_FILES = [
  {name: 'vaccine-card.pdf', size: 420 * 1024}, {name: 'xray-left-paw.png', size: 2.4 * 1024 * 1024},
  {name: 'invoice.docx', size: 90 * 1024}, {name: 'bloodwork.pdf', size: 610 * 1024},
];
