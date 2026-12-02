export interface ClientRow { id: string; name: string; visits: number; lastMs: number }
export interface Visit { id: string; customerId?: string | null; membershipId: string; status: string; startMs: number }

interface ClientsModel {
  clientRows(appointments: Visit[], membershipId: string, nameOf: (id: string) => string | null | undefined): ClientRow[];
  filterRows<T extends {name: string}>(rows: T[], query: string): T[];
  historyOf<V extends Visit>(visits: V[], membershipId: string): {visits: V[]; done: number; noShow: number; cancelled: number};
  visibleNotes<N extends {id: string; [field: string]: unknown}>(notes: N[], customerId: string, membershipId: string): N[];
}
declare const clientsModel: ClientsModel;
export default clientsModel;
