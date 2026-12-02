/* Helpers shared by the per-shop tenant modules. Pure: no state, no generator code. */
const iv = (a, b) => ({startMin: a, endMin: b});
const OPEN = (days, ...intervals) => Object.fromEntries(days.map((d) => [d, intervals.map(([a, b]) => iv(a, b))]));

module.exports = {iv, OPEN};
