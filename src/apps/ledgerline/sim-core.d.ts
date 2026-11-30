/** Types of the CommonJS engine in sim-core.js. */
export type OrderStatus = 'new' | 'picking' | 'shipped' | 'delivered' | 'cancelled';
export type InvoiceStatus = 'draft' | 'approved' | 'partial' | 'paid' | 'void' | 'refunded';
export type PoStatus = 'draft' | 'sent' | 'partial' | 'received' | 'cancelled';
export interface Product { sku: string; name: string; cat: string; cost: number; price: number; reorder: number; supplier: string }
export interface Lot { id: string; sku: string; wh: string; qty: number; cost: number }
export interface Customer { id: string; name: string; email: string; creditLimit: number; terms: number; tier: string; created: number }
export interface Supplier { id: string; name: string; email: string; leadDays: number }
export interface OrderLine { sku: string; qty: number; price: number }
export interface SalesOrder { id: string; customer: string; status: OrderStatus; created: number; lines: OrderLine[]; net: number; shippedAt?: number }
export interface PoLine { sku: string; qty: number; cost: number; received: number }
export interface PurchaseOrder { id: string; supplier: string; status: PoStatus; created: number; lines: PoLine[]; receivedAt?: number }
export interface InvoiceLine { sku: string; desc: string; qty: number; unit: number; net: number }
export interface Invoice { id: string; customer: string; order: string; lines: InvoiceLine[]; net: number; tax: number; total: number; paid: number; refunded: number; status: InvoiceStatus; issued: number; due: number; cogs: number; approvedAt?: number }
export interface Bill { id: string; po: string; supplier: string; amount: number; paid: number; at: number; due: number }
export interface BankTxn { id: string; kind: 'in' | 'out'; amount: number; ref: string; at: number; matched: boolean }
export interface Payment { id: string; invoice: string; amount: number; at: number }
export interface JournalLine { acct: string; dr: number; cr: number }
export interface JournalEntry { id: string; memo: string; src: string; at: number; period: number; lines: JournalLine[] }
export interface SimEvent { id: string; kind: string; msg: string; at: number }
export interface Notification { id: string; kind: string; msg: string; at: number; read: boolean; target: {screen: string; id: string} | null }
export interface Presence { name: string; role: string; status: string }
export interface Daily { day: number; revenue: number; cogs: number; orders: number }
export interface Account { code: string; name: string; type: string }
export interface Sim {
  step: number; clock: number; closedThrough: number;
  counters: Record<string, number>;
  settings: {autoApprove: boolean; autoPay: boolean; taxBps: number};
  accounts: Record<string, number>;
  journal: JournalEntry[]; events: SimEvent[]; notifications: Notification[]; payments: Payment[]; bank: BankTxn[]; bills: Bill[];
  closes: {period: number; at: number; net: number}[];
  products: Product[]; lots: Lot[]; customers: Customer[]; suppliers: Supplier[]; salesOrders: SalesOrder[]; purchaseOrders: PurchaseOrder[]; invoices: Invoice[];
  series: {revenue: number[]; orders: number[]; cash: number[]};
  daily: Daily[]; presence: Presence[];
}
export type Result = {ok: true; state: Sim; id?: string; refund?: number; allocation?: number[]; count?: number} | {ok: false; error: string; state: Sim; blockers?: string[]};
interface Engine {
  STEP_MIN: number; PERIOD_MIN: number; TAX_BPS: number; WAREHOUSES: {id: string; name: string; capacity: number}[]; ORDER_STATES: OrderStatus[]; ACCOUNTS: Account[];
  LIMITS: Record<string, number>; BUCKETS: string[];
  createState(seed: string): Sim;
  tick(state: Sim, seed: string, n: number): Sim;
  allocate(total: number, weights: number[]): number[];
  canTransition(a: string, b: string): boolean;
  onHand(s: Sim, sku: string, wh?: string): number;
  reserved(s: Sim, sku: string): number;
  available(s: Sim, sku: string): number;
  inventoryValue(s: Sim): number;
  openBills(s: Sim): number;
  siteUnits(s: Sim, wh: string): number;
  undoAction(s: Sim, u: {kind: string; id: string; sku?: string; wh?: string; delta?: number; after?: number}): Result;
  revertAdjustment(s: Sim, input: {sku: string; wh: string; delta: number; expectedOnHand: number}): Result;
  receivables(s: Sim): {buckets: {label: string; amount: number; count: number}[]; total: number};
  payables(s: Sim): {buckets: {label: string; amount: number; count: number}[]; total: number};
  trialBalance(s: Sim): {rows: (Account & {balance: number; debit: number; credit: number})[]; debit: number; credit: number};
  profitAndLoss(s: Sim): {revenue: number; cogs: number; gross: number; opex: number; net: number};
  balanceSheet(s: Sim): {cash: number; receivables: number; inventory: number; assets: number; payable: number; tax: number; liabilities: number; owner: number; earnings: number; equity: number};
  balance(i: Invoice): number;
  isOpen(i: Invoice): boolean;
  period(s: Sim): number;
  customerName(s: Sim, id: string): string;
  closeChecklist(s: Sim): string[];
  approveInvoice(s: Sim, id: string): Result;
  unapproveInvoice(s: Sim, id: string): Result;
  removeCustomer(s: Sim, id: string): Result;
  voidInvoice(s: Sim, id: string): Result;
  recordPayment(s: Sim, id: string, amount: number): Result;
  refundInvoice(s: Sim, id: string): Result;
  cancelOrder(s: Sim, id: string): Result;
  advanceOrder(s: Sim, id: string): Result;
  createPurchaseOrder(s: Sim, input: {supplier: string; lines: {sku: string; qty: number; cost: number}[]}): Result;
  receivePO(s: Sim, id: string, qtys?: number[]): Result;
  cancelPO(s: Sim, id: string): Result;
  adjustStock(s: Sim, input: {sku: string; wh: string; delta: number; reason: string}): Result;
  postJournal(s: Sim, input: {memo: string; lines: {acct: string; dr?: number; cr?: number}[]; period?: number}): Result;
  createCustomer(s: Sim, input: {name: string; email: string; creditLimit: number}): Result;
  payBill(s: Sim, id: string, amount?: number): Result;
  reconcileAll(s: Sim): Result;
  reconcileOne(s: Sim, id: string): Result;
  closeMonth(s: Sim): Result;
  markRead(s: Sim, id?: string): {ok: true; state: Sim};
  setSetting(s: Sim, key: string, value: boolean): {ok: true; state: Sim};
}
declare const engine: Engine;
export default engine;
