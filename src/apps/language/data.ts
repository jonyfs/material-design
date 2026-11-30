import {fixtures as f} from '../_shared';
import logicModule from './logic';

const unwrap = <T,>(m: unknown): T => ((m as {default?: unknown}).default ?? m) as T;
export const logic = unwrap<{
  normalize(s: string): string;
  checkAnswer(input: string, answers: string[]): boolean;
  xpFor(correct: number, total: number, streak: number): number;
  nextBox(box: number, correct: boolean): number;
  intervalDays(box: number): number;
  isDue(c: {due: number}): boolean;
  sortRows<T extends object>(rows: T[], key: string, dir: 'asc' | 'desc'): T[];
}>(logicModule);

/** Zelani is an invented language: no real language, so the demo stays English-only. */
export interface Word { id: string; zel: string; en: string }
export const words: Word[] = [
  ['veshi', 'water'], ['tamo', 'bread'], ['kelo', 'sun'], ['nira', 'moon'], ['doru', 'house'], ['sela', 'river'],
  ['fonu', 'tree'], ['tesa', 'road'], ['quin', 'bird'], ['garu', 'stone'], ['ziba', 'fire'], ['rilu', 'star'],
].map(([zel, en]) => ({id: zel, zel, en}));

export const units = [
  {id: 'u1', title: 'Basics', shape: 'cookie6', words: ['veshi', 'tamo', 'kelo', 'nira']},
  {id: 'u2', title: 'Places', shape: 'clover4', words: ['doru', 'sela', 'fonu', 'tesa']},
  {id: 'u3', title: 'Nature', shape: 'flower', words: ['quin', 'garu', 'ziba', 'rilu']},
];

export interface Question { zel: string; answer: string; options: string[] }
export function questionsFor(unitId: string): Question[] {
  const u = units.find((x) => x.id === unitId) ?? units[0];
  return u.words.map((id, i) => {
    const w = words.find((x) => x.id === id)!;
    const others = words.filter((x) => x.id !== id);
    const r = f.rng(`${unitId}-${i}`);
    const a = f.pick(r, others), b = f.pick(r, others.filter((x) => x.id !== a.id));
    const options = [w.en, a.en, b.en].sort((x, y) => f.hash(`${unitId}${i}${x}`) - f.hash(`${unitId}${i}${y}`));
    return {zel: w.zel, answer: w.en, options};
  });
}

const names = f.people(8, 'lingo-board');
export const board = names.map((p, i) => ({id: p.id, name: p.name, xp: 1260 - i * 140 + (i % 3) * 25, streak: 40 - i * 4 + (i % 2) * 3, league: i < 3 ? 'Gold' : 'Silver'}));
export const achievements = [
  {key: 'a1', label: 'First lesson', supporting: 'Finish any lesson', shape: 'sunny'},
  {key: 'a2', label: 'Perfect score', supporting: 'Answer every question right', shape: 'gem'},
  {key: 'a3', label: 'Week streak', supporting: 'Practise seven days in a row', shape: 'burst'},
  {key: 'a4', label: 'Word collector', supporting: 'Review 10 cards', shape: 'heart'},
];
