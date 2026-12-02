/** Types of the CommonJS tenant table in tenants.js. All data is invented. */
import type {OperatingModel, PlanKey, Role, EmploymentKind} from '../features/engine/model';
export interface Interval { startMin: number; endMin: number }
/** [first name, last name, roles, employment kind] */
export type TeamRow = [string, string, Role[], EmploymentKind];
/** [key, name, category, durationMin, minCents, maxCents, weight, needsBasin, waitMin] */
export type ServiceRow = [string, string, string, number, number, number, number, boolean, number];
export interface ThemeData {
  themeSlug: string | null; seed: string; variant: string; shapeLanguage: string; radii: string[]; shapes: string[];
  typeEmphasis: string; imagery: string; hero: string; motion: string;
}
export interface TenantSpec {
  slug: string; code: string; name: string; tagline: string; archetype: string; city: string; tz: string; currency: string;
  operatingModel: OperatingModel; plan: PlanKey; clients: number; chairs: number; basins: number;
  hours: Record<number, Interval[]>;
  team: TeamRow[];
  services: ServiceRow[];
  addons: [string, number, number][];
  bundles: [string, string, number, number, number][];
  club: [string, number, [string, number | null][]][];
  clubShareBps: number; recurrenceShareBps: number;
  behavior: {intervalDays: number; noShowBps: number; cancelBps: number; walkInBps: number; addonBps: number; depositBps: number; peak: [number, number]; noticeBps: number};
  policy: {freeCancelHours: number; feeKind: 'fixed' | 'percent'; feeValue: number; oldFeeValue: number; depositMaxPercent: number};
  productAttachBps: number; productsPerBarberDayX100: number; chairRentCents?: number;
  theme: ThemeData;
}
declare const tenants: {
  TENANTS: TenantSpec[];
  FIRST_NAMES: string[]; LAST_NAMES: string[];
  PRODUCTS: [string, number, number, boolean][];
  REVIEW_TEXT: Record<number, string[]>; NOTE_TEXT: string[];
  HOLIDAYS: [string, string][];
  SLUGS: string[];
  bySlug(slug: string): TenantSpec | undefined;
};
export default tenants;
