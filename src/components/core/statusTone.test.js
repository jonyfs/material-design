import test from 'node:test';
import assert from 'node:assert/strict';
import {STATUS_TONES, statusRoles, statusName} from './statusTone.js';
import {SEMANTIC_ROLES} from '../../theme/semantic-role-names.js';

test('every tone maps to a container and an on-container role', () => {
  for (const tone of STATUS_TONES) {
    const r = statusRoles(tone);
    assert.ok(r.container && r.content, tone);
  }
});
test('status tones use roles that exist in every theme', () => {
  for (const tone of ['success', 'warning', 'info']) {
    const r = statusRoles(tone);
    assert.ok(SEMANTIC_ROLES.includes(r.container), r.container);
    assert.ok(SEMANTIC_ROLES.includes(r.content), r.content);
  }
  assert.equal(statusRoles('error').container, 'errorContainer');
  assert.equal(statusRoles('error').content, 'onErrorContainer');
});
test('unknown tone falls back to neutral', () => {
  assert.deepEqual(statusRoles('nope'), statusRoles('neutral'));
  assert.deepEqual(statusRoles(undefined), statusRoles('neutral'));
});
test('the accessible name is the label unless the override contains it', () => {
  assert.equal(statusName('Overdue'), 'Overdue');
  assert.equal(statusName('Overdue', ''), 'Overdue');
  assert.equal(statusName('Overdue', 'Status: overdue'), 'Status: overdue');
  assert.equal(statusName('Overdue', 'Late'), 'Overdue');
});
