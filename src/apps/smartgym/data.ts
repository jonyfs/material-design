/* Fictional sample data for SmartGym. English only, no real people, clubs or brands. Day 0 is 2026-06-15. */

export type Group = 'Chest' | 'Back' | 'Legs' | 'Shoulders' | 'Arms' | 'Core';

export interface Exercise {
  id: string;
  name: string;
  group: Group;
  equipment: 'Barbell' | 'Dumbbell' | 'Cable' | 'Machine' | 'Bodyweight' | 'Kettlebell';
}

export const exercises: Exercise[] = [
  {id: 'bench', name: 'Bench press', group: 'Chest', equipment: 'Barbell'},
  {id: 'incline-db', name: 'Incline dumbbell press', group: 'Chest', equipment: 'Dumbbell'},
  {id: 'fly', name: 'Cable fly', group: 'Chest', equipment: 'Cable'},
  {id: 'row', name: 'Bent over row', group: 'Back', equipment: 'Barbell'},
  {id: 'pulldown', name: 'Lat pulldown', group: 'Back', equipment: 'Cable'},
  {id: 'pullup', name: 'Pull-up', group: 'Back', equipment: 'Bodyweight'},
  {id: 'squat', name: 'Back squat', group: 'Legs', equipment: 'Barbell'},
  {id: 'leg-press', name: 'Leg press', group: 'Legs', equipment: 'Machine'},
  {id: 'rdl', name: 'Romanian deadlift', group: 'Legs', equipment: 'Barbell'},
  {id: 'lunge', name: 'Walking lunge', group: 'Legs', equipment: 'Dumbbell'},
  {id: 'kb-swing', name: 'Kettlebell swing', group: 'Legs', equipment: 'Kettlebell'},
  {id: 'ohp', name: 'Overhead press', group: 'Shoulders', equipment: 'Barbell'},
  {id: 'lateral', name: 'Lateral raise', group: 'Shoulders', equipment: 'Dumbbell'},
  {id: 'curl', name: 'Biceps curl', group: 'Arms', equipment: 'Dumbbell'},
  {id: 'dip', name: 'Triceps dip', group: 'Arms', equipment: 'Bodyweight'},
  {id: 'plank', name: 'Plank', group: 'Core', equipment: 'Bodyweight'},
];

export interface Template {id: string; name: string; minutes: number; exerciseIds: string[]}

export const templates: Template[] = [
  {id: 't-push', name: 'Push day', minutes: 55, exerciseIds: ['bench', 'incline-db', 'ohp', 'lateral', 'dip']},
  {id: 't-pull', name: 'Pull day', minutes: 50, exerciseIds: ['row', 'pulldown', 'pullup', 'curl']},
  {id: 't-legs', name: 'Leg day', minutes: 60, exerciseIds: ['squat', 'rdl', 'leg-press', 'lunge', 'kb-swing']},
];

export interface GymClass {
  id: string;
  name: string;
  trainer: string;
  day: number;
  time: string;
  capacity: number;
  booked: string[];
  waitlist: string[];
}

export const initialClasses: GymClass[] = [
  {id: 'c-hiit', name: 'HIIT circuit', trainer: 'Maya Lin', day: 0, time: '18:30', capacity: 3, booked: ['ana', 'ben'], waitlist: []},
  {id: 'c-yoga', name: 'Mobility and yoga', trainer: 'Sam Ortiz', day: 1, time: '07:00', capacity: 2, booked: ['cy', 'dee'], waitlist: []},
  {id: 'c-strength', name: 'Strength basics', trainer: 'Jules Park', day: 2, time: '12:15', capacity: 4, booked: ['eli'], waitlist: []},
  {id: 'c-pt', name: 'Personal training session', trainer: 'Maya Lin', day: 3, time: '09:00', capacity: 1, booked: ['ana'], waitlist: []},
];

export interface FeedPost {id: string; who: string; role: 'Friend' | 'Coach'; text: string; likes: number}

export const feed: FeedPost[] = [
  {id: 'p1', who: 'Ana Costa', role: 'Friend', text: 'Personal best on the back squat: 5 reps at 100 kg.', likes: 12},
  {id: 'p2', who: 'Jules Park', role: 'Coach', text: 'Deload week for the whole strength group. Keep the weights light and the form clean.', likes: 31},
  {id: 'p3', who: 'Ben Wu', role: 'Friend', text: 'Three weeks in a row hitting the weekly volume goal.', likes: 7},
];

export interface Measurement {id: string; label: string; value: string}

export const measurements: Measurement[] = [
  {id: 'm-weight', label: 'Body weight', value: '78.4 kg'},
  {id: 'm-waist', label: 'Waist', value: '84 cm'},
  {id: 'm-chest', label: 'Chest', value: '101 cm'},
];

export const trackingSeconds = 6;
