import {words} from './data';

export interface LessonRun { unit: string; step: number; picked: string | null; checked: boolean; correct: number; done: boolean; rating: number; xpGained: number }
export interface LingoState {
  xp: number; streak: number; goalMin: number; name: string; nameDraft: string; nameError: string | null;
  done: Record<string, number>; run: LessonRun | null; snack: string | null;
  mode: 'translate' | 'listen'; answer: string; otp: string; practiceMsg: string | null; score: number; timerEnd: number | null;
  cards: Record<string, {box: number; due: number}>; flipped: boolean; reviewed: number;
  boardSort: string; boardDir: 'asc' | 'desc'; scope: 'week' | 'all'; earned: string[];
}
export const initialState: LingoState = {
  xp: 340, streak: 6, goalMin: 10, name: 'Learner', nameDraft: 'Learner', nameError: null, done: {u1: 3}, run: null, snack: null,
  mode: 'translate', answer: '', otp: '', practiceMsg: null, score: 0, timerEnd: null,
  cards: Object.fromEntries(words.slice(0, 6).map((w, i) => [w.id, {box: 1 + (i % 3), due: i % 2 ? 0 : 2}])),
  flipped: false, reviewed: 0, boardSort: 'xp', boardDir: 'desc', scope: 'week', earned: ['a1'],
};
