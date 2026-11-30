declare const amount: {
  parseCents(text: string, max?: number): number | null;
  amountError(text: string, max?: number): string | null;
};
export default amount;
