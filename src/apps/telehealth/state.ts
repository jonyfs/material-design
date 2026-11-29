import {initialVisits, initialThreads, isoDay, type Visit, type Thread} from './data';
import type {UploadFile} from '../../components/forms/FileUpload';

export interface Draft { services: string[]; staff: string | null; day: string; slot?: string; reason: string; consent: boolean; signature: string; files: UploadFile[] }
export interface ClinicState {
  visits: Visit[]; threads: Thread[]; draft: Draft; step: number; submitted: boolean;
  tab: 'up' | 'past'; filterStaff: string | null; filterOpen: boolean; ratings: Record<string, number>;
  snack: string | null; undoId: string | null; cancelId: string | null; sideRecords: string[];
}
export const emptyDraft = (): Draft => ({services: [], staff: null, day: isoDay(1), slot: undefined, reason: '', consent: false, signature: '', files: []});
export const initialState: ClinicState = {
  visits: initialVisits, threads: initialThreads, draft: emptyDraft(), step: 0, submitted: false,
  tab: 'up', filterStaff: null, filterOpen: false, ratings: {v3: 4}, snack: null, undoId: null, cancelId: null, sideRecords: ['labs'],
};
