/** Pure swipe math for SwipeableRow, free of React. The row slides toward the start edge to reveal actions
 *  that sit at the end edge: left in LTR (negative translateX), right in RTL (positive). */

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** translateX for a drag of `dx` px. `open` means the actions are already revealed when the drag starts. */
export function swipeOffset(dx: number, open: boolean, reveal: number, rtl: boolean): number {
  const d = rtl ? -dx : dx;
  const p = clamp(d + (open ? -reveal : 0), -reveal, 0);
  return rtl ? 0 - p : p;
}

/** How far past the actions the row can ever be pulled, in dp, and how much of the first pull it follows. */
const STRETCH = 48;
const GIVE = 0.55;

/**
 * translateX while the finger is down. Like `swipeOffset`, but past the actions the row stretches: it follows the
 * finger less and less and never passes `STRETCH`. The closed edge stays a wall, because there is nothing on that
 * side and a stretch would hint at actions.
 */
export function swipeDrag(dx: number, open: boolean, reveal: number, rtl: boolean): number {
  if (reveal <= 0) return 0;
  const at = swipeOffset(dx, open, reveal, rtl);
  const over = (rtl ? dx : -dx) + (open ? reveal : 0) - reveal;
  if (over <= 0) return at;
  const stretch = (over * GIVE * STRETCH) / (STRETCH + over * GIVE);
  return at + (rtl ? stretch : -stretch);
}

/** The unstretched drag from the closed edge that puts the row at `x`: `swipeDrag` undone. */
function dragAt(x: number, reveal: number, rtl: boolean): number {
  const past = Math.abs(x) - reveal;
  if (past <= 0) return x;
  // No finger pulls this far (actions removed while open, or a deep overshoot): count from the actions' edge.
  if (past >= STRETCH) return rtl ? reveal : -reveal;
  const over = (past * STRETCH) / (GIVE * (STRETCH - past));
  return rtl ? reveal + over : -(reveal + over);
}

/** Release speed, in px/ms, from which a gesture is a flick and its direction decides, not its distance. */
const FLICK = 0.11;

/**
 * translateX the row settles at on release. A flick (`vx` in px/ms, from the gesture) goes the way it points;
 * a slower release is fully revealed past half the reveal width, else closed.
 */
export function swipeSettle(dx: number, open: boolean, reveal: number, rtl: boolean, vx = 0): number {
  if (reveal <= 0) return 0;
  if (Math.abs(vx) > FLICK) {
    if (rtl) return vx > 0 ? reveal : 0;
    return vx < 0 ? -reveal : 0;
  }
  const p = Math.abs(swipeOffset(dx, open, reveal, rtl));
  return p > reveal / 2 ? (rtl ? reveal : -reveal) : 0;
}

/** Fastest spring start, in px/s: a harder flick would throw the row far past the actions. */
const MAX_VELOCITY = 2000;

/** Gesture speed (px/ms) as the `velocity` of `Animated.spring`, which integrates in seconds. */
export function springVelocity(vx: number): number {
  return clamp(vx * 1000, -MAX_VELOCITY, MAX_VELOCITY);
}

/** A finger that rested this long (ms) before lifting has no speed left, though the gesture still reports the last one. */
const REST = 100;

type Gesture = {dx: number; dy?: number; vx?: number};
type TouchEventLike = {nativeEvent?: {timestamp?: number}} | null | undefined;
const timeOf = (e: TouchEventLike) => e?.nativeEvent?.timestamp;
export interface SwipeResponderOptions {
  open: boolean;
  reveal: number;
  rtl: boolean;
  setValue: (x: number) => void;
  /** Stops a running spring and reports where the row is. The native driver answers later. */
  stop: (at: (x: number) => void) => void;
  /** `velocity` is the release speed in px/s, for the spring. */
  snap: (to: number, velocity: number) => void;
}

/**
 * The PanResponder config for a row. A claimed horizontal swipe is kept (a parent ScrollView asking for it
 * mid-swipe is refused), a row caught while it still moves is dragged from where it is, and if the system takes it anyway the row settles by distance, since the user did not let go,
 * so it is never left at a partial offset with `open` out of sync.
 */
export function swipeResponder({open, reveal, rtl, setValue, stop, snap}: SwipeResponderOptions) {
  let movedAt: number | undefined;
  /* Where the drag counts from, as a drag from the closed edge: the resting position, unless the row was caught. */
  const rest = swipeOffset(0, open, reveal, rtl);
  let from = rest;
  /* Where a row was caught stretched. From there back toward closed it follows the finger one to one: undone, a deep
     stretch is a drag of thousands of px. At `STRETCH` or more (actions
   * removed, or a hard flick's spring overshoot) no finger pull matches it, and `dragAt` counts from the edge. */
  let held: number | undefined;
  let pending = false;
  const back = (dx: number) => held !== undefined && (rtl ? dx <= 0 : dx >= 0);
  const dragged = (dx: number) => (back(dx) ? held! : from) + dx;
  const offset = (dx: number) => {
    const d = dragged(dx);
    // Still past the actions on the way back: already where the row is, so it is not stretched again.
    return back(dx) && (rtl ? d > reveal : d < -reveal) ? d : swipeDrag(d, false, reveal, rtl);
  };
  const settle = (g: Gesture, vx: number) => {
    const dx = dragged(g.dx);
    const to = swipeSettle(dx, false, reveal, rtl, vx);
    // A spring from the closed edge to the closed edge is not held by `overshootClamping`, so it must have no speed.
    const atWall = to === 0 && swipeDrag(dx, false, reveal, rtl) === 0;
    snap(to, atWall ? 0 : springVelocity(vx));
  };
  return {
    onMoveShouldSetPanResponder: (_: unknown, g: Gesture) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy ?? 0),
    onPanResponderGrant: () => {
      from = rest;
      held = undefined;
      pending = true;
      /* The answer moves nothing by itself: one that came after the release would cut the settle spring. */
      stop((x) => {
        const past = Math.abs(x) - reveal;
        from = dragAt(x, reveal, rtl);
        held = past > 0 && past < STRETCH ? x : undefined;
        pending = false;
      });
    },
    onPanResponderMove: (e: TouchEventLike, g: Gesture) => {
      movedAt = timeOf(e);
      if (!pending) setValue(offset(g.dx));
    },
    onPanResponderTerminationRequest: () => false,
    onPanResponderRelease: (e: TouchEventLike, g: Gesture) => {
      const now = timeOf(e);
      const rested = now !== undefined && movedAt !== undefined && now - movedAt > REST;
      settle(g, rested ? 0 : g.vx ?? 0);
    },
    onPanResponderTerminate: (_: unknown, g: Gesture) => settle(g, 0),
  };
}

/* What a revealed action stacks: a 22dp icon, a 4dp gap and the label, inside the 3dp keyboard ring (inset, since
   the row clips). */
const ICON_AND_GAP = 22 + 4;
const ACTION_CHROME = ICON_AND_GAP + 2 * 3;

/** The row height that holds an action, and how many label lines fit a row of `height` (0: not measured yet). */
export function actionFit(height: number, lineHeight: number, fontScale: number) {
  const line = lineHeight * fontScale;
  /* Two label lines fit with 1dp clipped at each end, which is empty icon box and line space: 56dp at 100% text. The
     ring is not counted here, so under 64dp it can touch the label. */
  return {
    minHeight: Math.max(48, Math.ceil(ACTION_CHROME + line)),
    lines: height > 0 && height < ICON_AND_GAP + 2 * line - 2 ? 1 : 2,
  };
}
