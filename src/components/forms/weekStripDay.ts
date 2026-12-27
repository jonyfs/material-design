/** The rules of a `WeekStrip` day, free of React so node:test can read them. */
export type DayAvailability = 'open' | 'few' | 'full' | 'closed' | 'none' | 'unknown';
export type DayWords = Partial<Record<'few' | 'full' | 'closed' | 'none' | 'unknown', string | undefined>>;
type Day = {date: string; availability?: DayAvailability | undefined; selectable?: boolean | undefined};

/** The size of a day and the space between days in the scrolling layout, in dp. */
export const DAY_WIDTH = 56;
export const DAY_GAP = 6;

const WORDS = {few: 'few times left', full: 'fully booked', closed: 'closed', none: 'nothing available', unknown: 'availability unknown'};

/** What the accessible name says after the date. An open day says nothing. */
export function dayNote(availability: DayAvailability | undefined, labels?: DayWords): string {
  if (!availability || availability === 'open') return '';
  const word = labels?.[availability] ?? WORDS[availability];
  return word ? `, ${word}` : '';
}

/** A closed day cannot be chosen unless it says it can, to show why it is closed. */
export const isBlocked = (d: Day | undefined): boolean => d?.availability === 'closed' && !d.selectable;

/** The one tab stop of the group: the chosen day, else the first day that is not closed, else the first that can be chosen. */
export function tabStop(days: Day[], selected: string | undefined): number {
  const found = [
    days.findIndex((d) => d.date === selected && !isBlocked(d)),
    days.findIndex((d) => d.availability !== 'closed'),
    days.findIndex((d) => !isBlocked(d)),
  ].find((i) => i >= 0);
  return found ?? 0;
}

/**
 * Where day `index` sits in the scrolling strip, from the left edge, in the shape `revealOffset` reads. The days have a
 * fixed width, so nothing needs to be measured but the strip itself.
 */
export function dayBox({index, count, rtl}: {index: number; count: number; rtl: boolean}) {
  const content = count * (DAY_WIDTH + DAY_GAP) - DAY_GAP;
  const start = index * (DAY_WIDTH + DAY_GAP);
  return {x: rtl ? content - start - DAY_WIDTH : start, width: DAY_WIDTH, content, peek: DAY_WIDTH / 2};
}
