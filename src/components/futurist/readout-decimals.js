/** The most places a tweening readout shows. A float artefact (0.1 + 0.2) would otherwise show 17. */
export const MAX_DECIMALS = 4;

/**
 * Decimal places a number is written with: 72 has 0, 72.4 has 1. Exponent form counts the places the
 * value really has (1.5e-7 has 8, 1e21 has 0), and the result is capped at MAX_DECIMALS.
 *
 * @param {number} n
 * @returns {number}
 */
export function decimals(n) {
  if (!Number.isFinite(n)) return 0;
  const m = /^-?\d+(?:\.(\d+))?(?:e([+-]\d+))?$/i.exec(String(n));
  if (!m) return 0;
  const places = (m[1] ? m[1].length : 0) - (m[2] ? Number(m[2]) : 0);
  return Math.min(Math.max(places, 0), MAX_DECIMALS);
}
