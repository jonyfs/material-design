export interface HoursDay { weekday: number; day: string; ranges: {startMin: number; endMin: number}[] }
export interface TimeOffRow { id: string; startMs: number; endMs: number; reason: string }
type LooseRow = {id: string; [field: string]: unknown};

interface MeModel {
  hoursRows(slots: LooseRow[], membershipId: string): HoursDay[];
  timeOffRows(rows: LooseRow[], membershipId: string, nowMs: number): TimeOffRow[];
  clock(min: number): string;
}
declare const meModel: MeModel;
export default meModel;
