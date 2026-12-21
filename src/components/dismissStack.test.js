import test from 'node:test';
import assert from 'node:assert/strict';
import {createDismissStack} from './dismissStack.ts';

/** A surface the way the hook registers one: the order is taken when it opens, the callback is read at press time. */
function surface(stack, log, name, {dismissible = true, order = stack.nextOrder()} = {}) {
  return stack.add({order, dismiss: () => (dismissible ? () => log.push(name) : undefined)});
}

test('with nothing open, back is not handled: the app or the system gets it', () => {
  assert.equal(createDismissStack().handleBack(), false);
});

test('one press dismisses only the topmost surface, and the next press the one under it', () => {
  const stack = createDismissStack();
  const log = [];
  surface(stack, log, 'detail');
  const removeDialog = surface(stack, log, 'dialog');
  assert.equal(stack.handleBack(), true);
  assert.deepEqual(log, ['dialog']);
  removeDialog();
  assert.equal(stack.handleBack(), true);
  assert.deepEqual(log, ['dialog', 'detail']);
});

test('the order of opening decides, not the order of registration (React runs child effects first)', () => {
  const stack = createDismissStack();
  const log = [];
  const parent = stack.nextOrder(); // a parent renders before its child...
  const child = stack.nextOrder();
  surface(stack, log, 'child', {order: child}); // ...but the child's effect registers first
  surface(stack, log, 'parent', {order: parent});
  stack.handleBack();
  assert.deepEqual(log, ['child']);
});

test('a surface that closes under an open one leaves the top one in charge', () => {
  const stack = createDismissStack();
  const log = [];
  const removeOuter = surface(stack, log, 'outer');
  surface(stack, log, 'inner');
  removeOuter();
  stack.handleBack();
  assert.deepEqual(log, ['inner']);
});

test('a top surface without a dismiss callback shields the ones under it and leaves back unhandled', () => {
  const stack = createDismissStack();
  const log = [];
  surface(stack, log, 'detail');
  const removeBlocking = surface(stack, log, 'blocking', {dismissible: false});
  assert.equal(stack.handleBack(), false);
  assert.deepEqual(log, []);
  removeBlocking();
  assert.equal(stack.handleBack(), true);
  assert.deepEqual(log, ['detail']);
});

test('removing twice is harmless', () => {
  const stack = createDismissStack();
  const log = [];
  surface(stack, log, 'under');
  const remove = surface(stack, log, 'top');
  remove();
  remove();
  stack.handleBack();
  assert.deepEqual(log, ['under']);
});
