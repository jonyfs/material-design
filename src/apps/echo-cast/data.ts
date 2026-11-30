import LogicModule from './logic';
import {fixtures as f} from '../_shared';

export interface Show { id: string; name: string; host: string; topic: string; blurb: string }
export interface Episode { id: string; showId: string; show: string; title: string; topic: string; blurb: string; seconds: number; mb: number; day: number }
export interface Download { status: 'queued' | 'downloading' | 'done'; progress: number }

const L = ((LogicModule as {default?: unknown}).default ?? LogicModule) as {
  formatTime(s: number): string;
  skip(p: number, d: number, dur: number): number;
  tick(p: number, dur: number, speed: number): {position: number; ended: boolean};
  nextInQueue(q: string[], id: string): string | null;
  toggleIn(l: string[], id: string): string[];
  filterEpisodes(e: Episode[], o: {query?: string; topics?: string[]}): Episode[];
  stepDownloads(d: Record<string, Download>): Record<string, Download>;
  storageUsed(d: Record<string, Download>, sizes: Record<string, number>): number;
};
export const {formatTime, skip, tick, nextInQueue, toggleIn, filterEpisodes, stepDownloads, storageUsed} = L;

export const TOPICS = ['Tech', 'Food', 'Life', 'Science', 'Culture'];

const hosts = f.people(5, 'echo-hosts');
export const shows: Show[] = [
  {id: 'signal', name: 'Signal Path', host: hosts[0].name, topic: 'Tech', blurb: 'Plain-language conversations about how software gets built and why it breaks.'},
  {id: 'table', name: 'Table Talk', host: hosts[1].name, topic: 'Food', blurb: 'Cooks and growers on what ends up on the plate.'},
  {id: 'habit', name: 'Small Habits', host: hosts[2].name, topic: 'Life', blurb: 'Short daily stories about changing one thing at a time.'},
  {id: 'deep', name: 'Deep Field', host: hosts[3].name, topic: 'Science', blurb: 'Researchers explain the question behind the paper.'},
  {id: 'stage', name: 'Stage Left', host: hosts[4].name, topic: 'Culture', blurb: 'Theatre, film and music from the people who make them.'},
];

const TITLES: Record<string, string[]> = {
  signal: ['Why cold starts feel slow', 'The case for boring tools', 'Reading other peoples code', 'Shipping on a Friday'],
  table: ['Salt, fat and patience', 'A farm that sells out in an hour', 'Fermentation for beginners', 'The last good tomato'],
  habit: ['Ten minutes before coffee', 'The two-minute reset', 'Walking meetings', 'Say no on Monday'],
  deep: ['What a quiet star can tell us', 'Counting birds from space', 'The slow science of soil', 'Why ice sings'],
  stage: ['Directing with no budget', 'A score for a silent film', 'Understudies and second chances', 'The last night of a long run'],
};
const r = f.rng('echo-episodes');
export const episodes: Episode[] = shows.flatMap((s) => TITLES[s.id].map((title, i) => ({
  id: `${s.id}-${i + 1}`, showId: s.id, show: s.name, title, topic: s.topic,
  blurb: `${s.host} and a guest dig into "${title.toLowerCase()}" with stories, examples and a few practical takeaways.`,
  seconds: 1200 + f.int(r, 0, 2400), mb: f.int(r, 18, 64), day: -(i * 3 + f.int(r, 0, 2)),
})));
export const sizes: Record<string, number> = Object.fromEntries(episodes.map((e) => [e.id, e.mb]));
export const FREE_MB = 512;
export const SPEEDS = ['0.8', '1', '1.25', '1.5', '2'];

export const episodeById = (id: string) => episodes.find((e) => e.id === id) ?? episodes[0];
export const showById = (id: string) => shows.find((s) => s.id === id) ?? shows[0];
export const latest = [...episodes].sort((a, b) => b.day - a.day).slice(0, 8);
