import LogicModule from './logic';
import {fixtures as f} from '../_shared';

type Cart = Line[];
export interface Line { key: string; id: string; name: string; price: number; options: string[]; qty: number }
export interface Totals { subtotal: number; discount: number; fee: number; tax: number; tip: number; total: number }
export interface MenuItem { id: string; name: string; blurb: string; price: number; section: string; veg: boolean }
export interface Place { id: string; name: string; cuisine: string; minutes: number; fee: number; rating: number; reviews: number; veg: boolean; blurb: string; menu: MenuItem[] }
export interface Order { id: string; placeId: string; place: string; lines: Line[]; total: number; mode: 'delivery' | 'pickup'; stage: number; day: number; rated: number }

const L = ((LogicModule as {default?: unknown}).default ?? LogicModule) as {
  addLine(c: Cart, item: {id: string; name: string; price: number}, options?: string[]): Cart;
  setQty(c: Cart, key: string, qty: number): Cart;
  totals(c: Cart, o: {mode?: string; fee?: number; tipPct?: number; promo?: string}): Totals;
  filterPlaces(p: Place[], o: {query?: string; cuisines?: string[]; veg?: boolean; maxMinutes?: number}): Place[];
  nextStage(stage: number, count: number): number;
  applyPromo(current: string, input: string): {code: string; ok: boolean; message: string};
  PROMOS: Record<string, number>;
};
export const {addLine, setQty, totals, filterPlaces, nextStage, applyPromo, PROMOS} = L;

const item = (id: string, name: string, blurb: string, price: number, section: string, veg = false): MenuItem => ({id, name, blurb, price, section, veg});

export const places: Place[] = [
  {id: 'cedar', name: 'Cedar Grill', cuisine: 'Grill', minutes: 25, fee: 2.99, rating: 4.6, reviews: 412, veg: false, blurb: 'Charcoal burgers and skewers.', menu: [
    item('cg1', 'Cedar burger', 'Beef patty, pickles, house sauce', 12.5, 'Mains'), item('cg2', 'Herb chicken skewers', 'Three skewers with flatbread', 13.9, 'Mains'),
    item('cg3', 'Grilled corn', 'Lime butter and chili salt', 5.5, 'Sides', true), item('cg4', 'Sweet potato fries', 'Smoked paprika dip', 6.2, 'Sides', true),
    item('cg5', 'Lemon soda', 'Sparkling, not too sweet', 3.4, 'Drinks', true), item('cg6', 'Charred peach', 'Mascarpone and honey', 6.8, 'Dessert', true)]},
  {id: 'willow', name: 'Willow Greens', cuisine: 'Salads', minutes: 15, fee: 1.99, rating: 4.4, reviews: 188, veg: true, blurb: 'Bowls and salads, all plants.', menu: [
    item('wg1', 'Harvest bowl', 'Roasted squash, farro, tahini', 11.8, 'Mains', true), item('wg2', 'Crunchy slaw bowl', 'Cabbage, edamame, sesame', 10.9, 'Mains', true),
    item('wg3', 'Lentil soup', 'Cumin and lemon', 6.9, 'Sides', true), item('wg4', 'Seeded crackers', 'Baked in house', 3.2, 'Sides', true),
    item('wg5', 'Green juice', 'Apple, cucumber, mint', 5.4, 'Drinks', true), item('wg6', 'Oat cookie', 'Chewy, with raisins', 2.8, 'Dessert', true)]},
  {id: 'harbor', name: 'Harbor Noodles', cuisine: 'Noodles', minutes: 40, fee: 3.49, rating: 4.7, reviews: 905, veg: true, blurb: 'Hand-pulled noodles and broth.', menu: [
    item('hn1', 'Spicy sesame noodles', 'Chili oil and peanuts', 12.2, 'Mains', true), item('hn2', 'Pork broth ramen', 'Soft egg, scallion', 14.5, 'Mains'),
    item('hn3', 'Steamed dumplings', 'Six pieces, ginger dip', 7.9, 'Sides'), item('hn4', 'Cucumber salad', 'Garlic and vinegar', 4.8, 'Sides', true),
    item('hn5', 'Barley tea', 'Served iced', 2.9, 'Drinks', true), item('hn6', 'Mochi trio', 'Matcha, plum, sesame', 6.4, 'Dessert', true)]},
  {id: 'ember', name: 'Ember Pizza', cuisine: 'Pizza', minutes: 30, fee: 2.49, rating: 4.5, reviews: 640, veg: true, blurb: 'Wood-fired, thin crust.', menu: [
    item('ep1', 'Margherita', 'Tomato, mozzarella, basil', 11.5, 'Mains', true), item('ep2', 'Fennel sausage pizza', 'Roasted onion, chili', 14.2, 'Mains'),
    item('ep3', 'Garlic knots', 'Parsley butter', 5.6, 'Sides', true), item('ep4', 'Arugula salad', 'Lemon and parmesan', 6.3, 'Sides', true),
    item('ep5', 'Blood orange soda', 'Sparkling', 3.6, 'Drinks', true), item('ep6', 'Olive oil cake', 'Citrus glaze', 5.9, 'Dessert', true)]},
  {id: 'atlas', name: 'Atlas Tacos', cuisine: 'Tacos', minutes: 20, fee: 1.49, rating: 4.3, reviews: 276, veg: true, blurb: 'Corn tortillas, bright salsas.', menu: [
    item('at1', 'Smoky mushroom tacos', 'Three tacos, pickled onion', 10.5, 'Mains', true), item('at2', 'Slow pork tacos', 'Three tacos, pineapple', 11.9, 'Mains'),
    item('at3', 'Black bean rice', 'Lime and cilantro', 4.9, 'Sides', true), item('at4', 'Chips and salsa', 'Three salsas', 5.2, 'Sides', true),
    item('at5', 'Hibiscus cooler', 'Lightly sweet', 3.5, 'Drinks', true), item('at6', 'Cinnamon churros', 'Chocolate dip', 6.1, 'Dessert', true)]},
  {id: 'juniper', name: 'Juniper Bakery', cuisine: 'Bakery', minutes: 35, fee: 2.99, rating: 4.8, reviews: 530, veg: true, blurb: 'Morning pastries and sandwiches.', menu: [
    item('jb1', 'Cardamom bun', 'Pearl sugar top', 4.2, 'Mains', true), item('jb2', 'Egg and chive sandwich', 'Soft roll', 8.4, 'Mains', true),
    item('jb3', 'Seeded loaf', 'Half loaf, sliced', 5.5, 'Sides', true), item('jb4', 'Fruit cup', 'Seasonal', 4.1, 'Sides', true),
    item('jb5', 'Oat latte', 'Hot or iced', 4.6, 'Drinks', true), item('jb6', 'Brown butter cookie', 'Sea salt', 3.3, 'Dessert', true)]},
];

export const CUISINES = [...new Set(places.map((p) => p.cuisine))];
export const SECTIONS = ['Mains', 'Sides', 'Drinks', 'Dessert'];
export const STAGES = [
  {title: 'Order placed', body: 'The kitchen has your order.', icon: 'receipt_long'},
  {title: 'Preparing', body: 'Your food is being cooked.', icon: 'skillet'},
  {title: 'On the way', body: 'Your courier is heading to you.', icon: 'delivery_dining'},
  {title: 'Delivered', body: 'Enjoy your meal.', icon: 'check'},
];
export const PICKUP_STAGES = [STAGES[0], STAGES[1], {title: 'Ready for pickup', body: 'Show your order number at the counter.', icon: 'storefront'}, {title: 'Picked up', body: 'Enjoy your meal.', icon: 'check'}];
export const stagesFor = (mode: string) => (mode === 'pickup' ? PICKUP_STAGES : STAGES);

export const SIZES = [{key: 'regular', label: 'Regular', extra: 0}, {key: 'large', label: 'Large', extra: 2.5}];
export const EXTRAS = [{key: 'sauce', label: 'Extra sauce', extra: 0.7}, {key: 'side', label: 'Add a side salad', extra: 3.2}, {key: 'nocutlery', label: 'No cutlery', extra: 0}];

export const me = f.person('fork-go-me');
export const addresses = [
  {id: 'home', label: 'Home', line: f.address('fork-home').full},
  {id: 'work', label: 'Work', line: f.address('fork-work').full},
];

export const initialOrders: Order[] = [
  {id: 'FG-1042', placeId: 'harbor', place: 'Harbor Noodles', lines: [{key: 'hn1|', id: 'hn1', name: 'Spicy sesame noodles', price: 12.2, options: [], qty: 2}], total: 31.9, mode: 'delivery', stage: 3, day: -3, rated: 5},
  {id: 'FG-1031', placeId: 'ember', place: 'Ember Pizza', lines: [{key: 'ep1|', id: 'ep1', name: 'Margherita', price: 11.5, options: [], qty: 1}, {key: 'ep3|', id: 'ep3', name: 'Garlic knots', price: 5.6, options: [], qty: 1}], total: 22.4, mode: 'pickup', stage: 3, day: -9, rated: 0},
];

export const money = (v: number) => f.money(v);
export const placeById = (id: string) => places.find((p) => p.id === id) ?? places[0];
export const sizeExtra = (k: string) => SIZES.find((s) => s.key === k)?.extra ?? 0;
export const extraPrice = (k: string) => EXTRAS.find((e) => e.key === k)?.extra ?? 0;
