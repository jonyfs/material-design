import type {Toast} from './toast';
import {initialVisits, initialThreads, isoDay, type Visit, type Thread} from './data';
import type {UploadFile} from '../../components/forms/FileUpload';

export interface Draft { services: string[]; staff: string | null; day: string; slot?: string; reason: string; consent: boolean; signature: string; files: UploadFile[] }
export interface ClinicState {
  visits: Visit[]; threads: Thread[]; draft: Draft; step: number;
  tab: 'up' | 'past'; filterStaff: string | null; filterOpen: boolean; ratings: Record<string, number>;
  toast: Toast | null; sideRecords: string[];
}
export const emptyDraft = (): Draft => ({services: [], staff: null, day: isoDay(1), slot: undefined, reason: '', consent: false, signature: '', files: []});
export const initialState: ClinicState = {
  visits: initialVisits, threads: initialThreads, draft: emptyDraft(), step: 0,
  tab: 'up', filterStaff: null, filterOpen: false, ratings: {v3: 4}, toast: null, sideRecords: ['labs'],
};
