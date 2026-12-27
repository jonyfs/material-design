import test from 'node:test';
import assert from 'node:assert/strict';
import {actionFit, springVelocity, swipeDrag, swipeOffset, swipeSettle} from './swipeCore.ts';

test('LTR: dragging left reveals, offset clamps to [-reveal, 0]', () => {
  assert.equal(swipeOffset(-30, false, 72, false), -30);
  assert.equal(swipeOffset(-200, false, 72, false), -72);
  assert.equal(swipeOffset(40, false, 72, false), 0);
  assert.equal(swipeOffset(20, true, 72, false), -52);
});
test('RTL: dragging right reveals, offset clamps to [0, reveal]', () => {
  assert.equal(swipeOffset(30, false, 72, true), 30);
  assert.equal(swipeOffset(200, false, 72, true), 72);
  assert.equal(swipeOffset(-40, false, 72, true), 0);
  assert.equal(swipeOffset(-20, true, 72, true), 52);
});
test('settle: opens past half the reveal, in the direction of the mode', () => {
  assert.equal(swipeSettle(-50, false, 72, false), -72);
  assert.equal(swipeSettle(-20, false, 72, false), 0);
  assert.equal(swipeSettle(50, false, 72, true), 72);
  assert.equal(swipeSettle(20, false, 72, true), 0);
  assert.equal(swipeSettle(10, true, 72, false), -72);
  assert.equal(swipeSettle(-10, true, 72, true), 72);
});
test('settle never returns -0', () => {
  assert.ok(Object.is(swipeSettle(0, false, 72, false), 0));
  assert.ok(Object.is(swipeSettle(0, false, 72, true), 0));
});

/* #232: a swipe taken away mid-gesture (a parent ScrollView, the system) left the row at a partial offset. */
import {swipeResponder} from './swipeCore.ts';

const harness = (open = false, rtl = false) => {
  const seen = {value: [], snap: [], velocity: []};
  const cfg = swipeResponder({open, reveal: 72, rtl, setValue: (v) => seen.value.push(v), snap: (v, velocity) => { seen.snap.push(v); seen.velocity.push(velocity); }});
  return {cfg, seen};
};

test('responder: claims only a horizontal drag past 8px', () => {
  const {cfg} = harness();
  assert.equal(cfg.onMoveShouldSetPanResponder(null, {dx: -12, dy: 2}), true);
  assert.equal(cfg.onMoveShouldSetPanResponder(null, {dx: -6, dy: 0}), false);
  assert.equal(cfg.onMoveShouldSetPanResponder(null, {dx: -12, dy: 20}), false);
});

test('responder: move follows the finger, release settles', () => {
  const {cfg, seen} = harness();
  cfg.onPanResponderMove(null, {dx: -30});
  cfg.onPanResponderRelease(null, {dx: -50});
  assert.deepEqual(seen.value, [-30]);
  assert.deepEqual(seen.snap, [-72]);
});

test('responder: keeps a horizontal swipe it has claimed instead of handing it to a scroll view', () => {
  const {cfg} = harness();
  assert.equal(cfg.onPanResponderTerminationRequest(null, {dx: -30}), false);
});

test('responder: a terminated swipe still settles, open or closed, never at a partial offset', () => {
  const a = harness();
  a.cfg.onPanResponderTerminate(null, {dx: -50});
  assert.deepEqual(a.seen.snap, [-72]);
  const b = harness();
  b.cfg.onPanResponderTerminate(null, {dx: -20});
  assert.deepEqual(b.seen.snap, [0]);
  const c = harness(true, true);
  c.cfg.onPanResponderTerminate(null, {dx: -10});
  assert.deepEqual(c.seen.snap, [72]);
});

/* #356 D2: a flick opens or closes the row, the open end stretches, and the spring starts at the finger's speed. */
const FLICK = 0.5, SLOW = 0.1;

test('settle: a flick decides by its direction, whatever the distance', () => {
  for (const rtl of [false, true]) {
    const s = rtl ? -1 : 1; // mirrored: every sign flips
    const opened = -72 * s;
    const settle = (dx, open, vx) => swipeSettle(dx * s, open, 72, rtl, vx * s);
    assert.equal(settle(-12, false, -FLICK), opened, 'a short flick opens');
    assert.equal(settle(-60, false, FLICK), 0, 'a flick back closes, past half');
    assert.equal(settle(12, false, FLICK), 0, 'a flick against the open direction leaves a closed row closed');
    assert.equal(settle(12, true, FLICK), 0, 'a short flick closes an open row');
    assert.equal(settle(-12, true, -FLICK), opened, 'a flick further open keeps it open');
    assert.equal(settle(60, true, -FLICK), opened, 'a flick open again wins over the distance');
  }
});

test('settle: below 0.11 px/ms the distance decides', () => {
  assert.equal(swipeSettle(-12, false, 72, false, -SLOW), 0);
  assert.equal(swipeSettle(-50, false, 72, false, SLOW), -72);
  assert.equal(swipeSettle(12, false, 72, true, SLOW), 0);
  assert.equal(swipeSettle(50, false, 72, true, -SLOW), 72);
});

test('settle: a row with no actions never opens, and never returns -0', () => {
  assert.ok(Object.is(swipeSettle(-50, false, 0, false, -FLICK), 0));
  assert.ok(Object.is(swipeSettle(-50, false, 72, false, FLICK), 0));
});

test('drag: follows the finger up to the bound, then stretches less and less', () => {
  for (const rtl of [false, true]) {
    const s = rtl ? -1 : 1;
    const drag = (dx, open = false) => Math.abs(swipeDrag(dx * s, open, 72, rtl));
    assert.equal(drag(-30), 30);
    assert.equal(drag(-72), 72);
    assert.ok(drag(-82) > 72 && drag(-82) < 82, 'past the bound it moves less than the finger');
    assert.ok(drag(-200) > drag(-120), 'and keeps moving');
    assert.ok(drag(-5000) < 72 + 48, 'but never past the limit');
    assert.ok(drag(-20, true) > 72, 'from open too');
    assert.equal(Math.sign(swipeDrag(-200 * s, false, 72, rtl)), -s, 'on the side the actions are on');
  }
});

test('drag: the closed edge is a wall, there is nothing to reveal on that side', () => {
  assert.equal(swipeDrag(40, false, 72, false), 0);
  assert.equal(swipeDrag(-40, false, 72, true), 0);
  assert.equal(swipeDrag(200, true, 72, false), 0);
});

test('drag: a row with no actions does not move', () => {
  assert.equal(swipeDrag(-100, false, 0, false), 0);
});

test('spring velocity: px/ms from the gesture to px/s for Animated.spring, capped', () => {
  assert.equal(springVelocity(-0.5), -500);
  assert.equal(springVelocity(0), 0);
  assert.equal(springVelocity(9), 2000);
  assert.equal(springVelocity(-9), -2000);
});

const at = (timestamp) => ({nativeEvent: {timestamp}});

test('responder: a release hands its velocity to the settle and to the spring', () => {
  const {cfg, seen} = harness();
  cfg.onPanResponderMove(at(100), {dx: -20, vx: -0.6});
  cfg.onPanResponderRelease(at(110), {dx: -20, vx: -0.6});
  assert.deepEqual(seen.snap, [-72]);
  assert.deepEqual(seen.velocity, [-600]);
});

test('responder: a finger that rests before lifting has no velocity, so distance decides', () => {
  const {cfg, seen} = harness();
  cfg.onPanResponderMove(at(100), {dx: -20, vx: -0.6});
  cfg.onPanResponderRelease(at(400), {dx: -20, vx: -0.6});
  assert.deepEqual(seen.snap, [0]);
  assert.deepEqual(seen.velocity, [0]);
});

test('responder: a swipe the system takes away is not a flick, distance decides', () => {
  const {cfg, seen} = harness();
  cfg.onPanResponderMove(at(100), {dx: -20, vx: -0.6});
  cfg.onPanResponderTerminate(at(110), {dx: -20, vx: -0.6});
  assert.deepEqual(seen.snap, [0]);
  assert.deepEqual(seen.velocity, [0]);
});

test('settle: react-native-web has no `I18nManager.isRTL`, so an undefined direction is left-to-right', () => {
  assert.equal(swipeSettle(-12, false, 72, undefined, -FLICK), -72);
  assert.equal(swipeSettle(12, true, 72, undefined, FLICK), 0);
});

/* `overshootClamping` in Animated compares start and target, so a spring from 0 to 0 with speed is not clamped: the row
   would bulge past the closed edge, and show the page behind it. */
test('responder: a row already at the closed edge takes no speed into the wall', () => {
  for (const rtl of [false, true]) {
    const s = rtl ? -1 : 1;
    const closed = harness(false, rtl);
    closed.cfg.onPanResponderRelease(at(110), {dx: 20 * s, vx: 0.6 * s});
    assert.deepEqual([closed.seen.snap, closed.seen.velocity], [[0], [0]], 'a flick against the open direction');
    const shut = harness(true, rtl);
    shut.cfg.onPanResponderRelease(at(110), {dx: 90 * s, vx: 0.6 * s});
    assert.deepEqual([shut.seen.snap, shut.seen.velocity], [[0], [0]], 'an open row dragged all the way shut');
    const part = harness(true, rtl);
    part.cfg.onPanResponderRelease(at(110), {dx: 30 * s, vx: 0.6 * s});
    assert.deepEqual([part.seen.snap, part.seen.velocity], [[0], [600 * s]], 'a flick shut from part way keeps its speed');
  }
});

test('actionFit: a row is at least 48dp and holds the icon, one label line and the ring', () => {
  assert.equal(actionFit(0, 16, 1).minHeight, 48);
  assert.equal(actionFit(0, 16, 2).minHeight, 64);
});
test('actionFit: the label takes one line only where two lines did not fit', () => {
  assert.equal(actionFit(52, 16, 1).lines, 1);
  assert.equal(actionFit(55, 16, 1).lines, 1);
  assert.equal(actionFit(56, 16, 1).lines, 2);
  assert.equal(actionFit(63, 16, 1).lines, 2);
  assert.equal(actionFit(80, 16, 2).lines, 1);
  assert.equal(actionFit(88, 16, 2).lines, 2);
  assert.equal(actionFit(0, 16, 1).lines, 2); // not measured yet
});

/* #382 N1: a row caught while its spring ran jumped, because the drag counted from the resting target. */
const caught = (x, {open = true, rtl = false} = {}) => {
  const seen = {value: [], snap: [], velocity: []};
  const cfg = swipeResponder({open, reveal: 72, rtl, setValue: (v) => seen.value.push(v), stop: (cb) => cb(x), snap: (v, velocity) => { seen.snap.push(v); seen.velocity.push(velocity); }});
  cfg.onPanResponderGrant();
  return {cfg, seen};
};
const near = (actual, expected, message) => assert.ok(Math.abs(actual - expected) < 1e-9, `${message ?? ''} ${actual} != ${expected}`);

test('responder: a row caught mid-spring is dragged from where it is, opening or closing', () => {
  for (const rtl of [false, true]) {
    const s = rtl ? -1 : 1;
    for (const open of [true, false]) {
      const {cfg, seen} = caught(-30 * s, {open, rtl});
      cfg.onPanResponderMove(null, {dx: 0});
      cfg.onPanResponderMove(null, {dx: -10 * s});
      near(seen.value[0], -30 * s, 'no jump');
      near(seen.value[1], -40 * s, 'follows the finger');
    }
  }
});

test('responder: a row caught past the actions stays there, the stretch is not applied twice', () => {
  for (const rtl of [false, true]) {
    const s = rtl ? -1 : 1;
    const at = swipeDrag(-130 * s, false, 72, rtl);
    const {cfg, seen} = caught(at, {rtl});
    cfg.onPanResponderMove(null, {dx: 0});
    near(seen.value[0], at);
    cfg.onPanResponderMove(null, {dx: -10 * s});
    near(seen.value[1], swipeDrag(-140 * s, false, 72, rtl));
  }
});

test('responder: a caught row settles by where it is, on release and on terminate', () => {
  for (const end of ['onPanResponderRelease', 'onPanResponderTerminate']) {
    const shut = caught(-20);
    shut.cfg[end](null, {dx: 0});
    assert.deepEqual(shut.seen.snap, [0], end);
    const open = caught(-50, {open: false});
    open.cfg[end](null, {dx: 0});
    assert.deepEqual(open.seen.snap, [-72], end);
  }
  const moving = caught(-20, {open: false});
  moving.cfg.onPanResponderRelease(at(110), {dx: 20, vx: 0.6});
  assert.deepEqual([moving.seen.snap, moving.seen.velocity], [[0], [0]], 'dragged to the wall: no speed into it');
});

/* With the native driver the position is read back asynchronously. */
test('responder: the row is not moved until its position is known', () => {
  let answer;
  const seen = {value: [], snap: []};
  const cfg = swipeResponder({open: true, reveal: 72, rtl: false, setValue: (v) => seen.value.push(v), stop: (cb) => { answer = cb; }, snap: (v) => seen.snap.push(v)});
  cfg.onPanResponderGrant();
  cfg.onPanResponderMove(null, {dx: -5});
  assert.deepEqual(seen.value, []);
  answer(-30);
  assert.deepEqual(seen.value, [], 'the answer alone moves nothing: after a release it would cut the settle spring');
  cfg.onPanResponderMove(null, {dx: -10});
  near(seen.value[0], -40);
  cfg.onPanResponderGrant(); // released before the answer
  cfg.onPanResponderRelease(null, {dx: 0});
  assert.deepEqual(seen.snap, [-72]);
});

/* The actions can change while the row is open: the row then sits further out than any stretch reaches. */
test('responder: a row left out past actions that are gone still closes with a slow drag', () => {
  for (const rtl of [false, true]) {
    const s = rtl ? -1 : 1;
    const {cfg, seen} = caught(-144 * s, {rtl});
    cfg.onPanResponderRelease(null, {dx: 60 * s});
    assert.deepEqual(seen.snap, [0]);
  }
});

/* #457 N1: undoing a deep stretch is a drag of thousands of px, so a row caught there barely came back. */
test('responder: a row caught stretched comes back with the finger, one to one, without a jump', () => {
  for (const rtl of [false, true]) {
    const s = rtl ? -1 : 1;
    for (const past of [0.1, 5, 20, 39, 41, 47.9]) {
      const x = -(72 + past) * s;
      const {cfg, seen} = caught(x, {rtl});
      for (const dx of [0, 1, past, past + 40, 500]) cfg.onPanResponderMove(null, {dx: dx * s});
      near(seen.value[0], x, `no jump at ${past}`);
      near(seen.value[1], x + s, `1px back at ${past}`);
      near(seen.value[2], -72 * s, `at the actions at ${past}`);
      near(seen.value[3], -32 * s, `40px inside at ${past}`);
      near(seen.value[4], 0, `the closed edge is a wall at ${past}`);
      cfg.onPanResponderRelease(null, {dx: (past + 40) * s});
      assert.deepEqual(seen.snap, [0], `settles by where it is at ${past}`);
    }
  }
});

test('responder: moving back and then out past the catch point stays continuous, and a new grant forgets it', () => {
  for (const rtl of [false, true]) {
    const s = rtl ? -1 : 1;
    const x = -112 * s;
    const {cfg, seen} = caught(x, {rtl});
    for (const dx of [10, 0, -0.001]) cfg.onPanResponderMove(null, {dx: dx * s});
    near(seen.value[0], -102 * s);
    near(seen.value[1], x);
    assert.ok(Math.abs(seen.value[2] - x) < 0.01, 'no jump going out');
  }
  let at = -112;
  const seen = [];
  const cfg = swipeResponder({open: true, reveal: 72, rtl: false, setValue: (v) => seen.push(v), stop: (cb) => cb(at), snap: () => {}});
  cfg.onPanResponderGrant();
  at = -72;
  cfg.onPanResponderGrant();
  cfg.onPanResponderMove(null, {dx: 10});
  near(seen[0], -62);
});
