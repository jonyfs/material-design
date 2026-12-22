/**
 * When the LoadingIndicator morphs, free of React so it can be unit tested. The interval and the turn are those of
 * Compose Material 3 (`LoadingIndicator.kt`: `MorphIntervalMillis` 650, `GlobalRotationDurationMillis` 4666). Compose morphs on a
 * spring that settles inside the interval; here it is an eased morph, and the shape then holds until the next step.
 */
export const STEP_MS = 650;
export const MORPH_MS = 400;
export const SPIN_MS = 4666;

/** The morph at `elapsed` ms: from shape `step` to the next one, eased progress `t`, and how long the reached shape still holds. */
export function morphAt(elapsed: number, steps: number, ease: (t: number) => number) {
  const into = elapsed % STEP_MS;
  const moving = into < MORPH_MS;
  return {step: Math.floor(elapsed / STEP_MS) % steps, t: moving ? ease(into / MORPH_MS) : 1, hold: moving ? 0 : STEP_MS - into};
}

type Host = {
  now: () => number;
  requestAnimationFrame: (run: () => void) => number;
  cancelAnimationFrame: (id: number) => void;
  setTimeout: (run: () => void, ms: number) => unknown;
  clearTimeout: (id: any) => void;
};

const realHost: Host = {
  now: () => Date.now(),
  requestAnimationFrame: (run) => requestAnimationFrame(run),
  cancelAnimationFrame: (id) => cancelAnimationFrame(id),
  setTimeout: (run, ms) => setTimeout(run, ms),
  clearTimeout: (id) => clearTimeout(id),
};

/**
 * Calls `draw` on each frame of a morph and once when the shape is reached, then sleeps through the hold on one timer.
 * Returns the function that stops it: after that nothing is scheduled.
 */
export function startMorph(steps: number, ease: (t: number) => number, draw: (step: number, t: number) => void, host: Host = realHost): () => void {
  const start = host.now();
  let cancel = () => {};
  const nextFrame = () => {
    const id = host.requestAnimationFrame(tick);
    cancel = () => host.cancelAnimationFrame(id);
  };
  const tick = () => {
    const {step, t, hold} = morphAt(host.now() - start, steps, ease);
    draw(step, t);
    if (!hold) { nextFrame(); return; }
    const id = host.setTimeout(nextFrame, hold);
    cancel = () => host.clearTimeout(id);
  };
  nextFrame();
  return () => cancel();
}
