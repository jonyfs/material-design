export interface Row { kind?: string; id: string; startMs: number }
interface TimelineModule {
  merge<T extends {id: string; startMs: number}>(a: T[], b: T[]): T[];
  placeNow<T extends {id: string; startMs: number; kind?: string}>(rows: T[], nowMs: number | null): (T | {kind: 'now'; id: 'now'; startMs: number})[];
}
declare const timeline: TimelineModule;
export default timeline;
