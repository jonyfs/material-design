/**
 * The motion tokens publish springs the way Material and Compose do: `damping` is a damping RATIO
 * (1 = critically damped) next to `stiffness` and `mass`. React Native's `Animated.spring` reads the
 * same key as a damping COEFFICIENT (c, in N·s/m). Spreading a token straight into it turned a ratio
 * of 0.6 into a ratio of about 0.01, which is a spring that rings for seconds. Always go through
 * `toRNSpring` before handing a token to `Animated.spring`.
 */

/** Damping ratio of a mass-spring-damper with coefficient `c`, stiffness `k` and mass `m`. */
export function dampingRatio(c, k, m = 1) {
  return c / (2 * Math.sqrt(k * m));
}

/** Token `{damping: ratio, stiffness, mass}` to the `{damping: coefficient, ...}` React Native wants. */
export function toRNSpring(token) {
  if (token === null || typeof token !== 'object') {
    throw new TypeError(`toRNSpring: expected a {damping, stiffness, mass} token, got ${String(token)}`);
  }
  const {damping, stiffness, mass = 1} = token;
  const num = (name, v, ok, rule) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || !ok(v)) {
      throw new RangeError(`toRNSpring: ${name} must be a finite number ${rule}, got ${String(v)}`);
    }
  };
  num('damping', damping, (v) => v >= 0, '>= 0 (a ratio)');
  num('stiffness', stiffness, (v) => v > 0, '> 0');
  num('mass', mass, (v) => v > 0, '> 0');
  return {damping: damping * 2 * Math.sqrt(stiffness * mass), stiffness, mass};
}

/** Unit step response (0 to 1, from rest) of `{c, k, m}` at time `t` seconds. Used by tests. */
export function stepResponse({c, k, m = 1}, t) {
  const w0 = Math.sqrt(k / m);
  const z = c / (2 * Math.sqrt(k * m));
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  }
  if (z === 1) return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
  const s = w0 * Math.sqrt(z * z - 1);
  const r1 = -z * w0 + s;
  const r2 = -z * w0 - s;
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}
