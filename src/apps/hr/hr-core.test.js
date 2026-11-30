const test = require('node:test');
const assert = require('node:assert/strict');
const h = require('./hr-core');

test('advance and retreat stop at the ends; rejected can be reopened', () => {
  assert.equal(h.advance('applied'), 'screen');
  assert.equal(h.advance('offer'), 'hired');
  assert.equal(h.advance('hired'), null);
  assert.equal(h.advance('rejected'), null);
  assert.equal(h.retreat('applied'), null);
  assert.equal(h.retreat('hired'), 'offer');
  assert.equal(h.retreat('rejected'), 'applied');
});

test('score is the mean of rated criteria, ignoring zeros, one decimal', () => {
  assert.equal(h.score({}), 0);
  assert.equal(h.score({skills: 0, communication: 0, culture: 0}), 0);
  assert.equal(h.score({skills: 5, communication: 0, culture: 0}), 5);
  assert.equal(h.score({skills: 4, communication: 3, culture: 3}), 3.3);
  assert.equal(h.score({skills: 5, communication: 5, culture: 5}), 5);
});

test('salaryFit is inclusive at both ends', () => {
  assert.equal(h.salaryFit([80000, 100000], 79999), 'below');
  assert.equal(h.salaryFit([80000, 100000], 80000), 'within');
  assert.equal(h.salaryFit([80000, 100000], 100000), 'within');
  assert.equal(h.salaryFit([80000, 100000], 100001), 'above');
});

test('overlaps: touching intervals do not conflict', () => {
  assert.equal(h.overlaps({start: 540, minutes: 60}, {start: 600, minutes: 30}), false);
  assert.equal(h.overlaps({start: 540, minutes: 60}, {start: 599, minutes: 30}), true);
  assert.equal(h.overlaps({start: 600, minutes: 30}, {start: 540, minutes: 60}), false);
  assert.equal(h.overlaps({start: 540, minutes: 0}, {start: 540, minutes: 30}), false);
});

test('hasConflict checks same day and same interviewer only', () => {
  const list = [{id: 'a', interviewerId: 's1', day: 2, start: 600, minutes: 60}];
  assert.equal(h.hasConflict(list, {interviewerId: 's1', day: 2, start: 630, minutes: 30}), true);
  assert.equal(h.hasConflict(list, {interviewerId: 's2', day: 2, start: 630, minutes: 30}), false);
  assert.equal(h.hasConflict(list, {interviewerId: 's1', day: 3, start: 630, minutes: 30}), false);
  assert.equal(h.hasConflict(list, {interviewerId: 's1', day: 2, start: 660, minutes: 30}), false);
  assert.equal(h.hasConflict(list, {interviewerId: 's1', day: 2, start: 630, minutes: 30}, 'a'), false);
});

test('formatMinutes pads and never prints fractions', () => {
  assert.equal(h.formatMinutes(0), '00:00');
  assert.equal(h.formatMinutes(9 * 60 + 5), '09:05');
  assert.equal(h.formatMinutes(17 * 60 + 30), '17:30');
  assert.equal(h.formatMinutes(17.5 * 60), '17:30');
  assert.equal(h.formatMinutes(24 * 60), '00:00');
  assert.equal(h.formatMinutes(-30), '23:30');
});

test('median time to hire: empty, odd, even', () => {
  assert.equal(h.median([]), 0);
  assert.equal(h.median([30]), 30);
  assert.equal(h.median([10, 40, 20]), 20);
  assert.equal(h.median([10, 21]), 16);
});

test('countLabel and offerRate', () => {
  assert.equal(h.countLabel(1, 'role'), '1 role');
  assert.equal(h.countLabel(0, 'role'), '0 roles');
  assert.equal(h.offerRate(0, 0), 0);
  assert.equal(h.offerRate(1, 3), 33);
  assert.equal(h.offerRate(3, 3), 100);
});

test('parseSalary rejects non finite and absurd values', () => {
  assert.equal(h.parseSalary('85,000'), 85000);
  assert.ok(Number.isNaN(h.parseSalary('1e999')));
  assert.ok(Number.isNaN(h.parseSalary('Infinity')));
  assert.ok(Number.isNaN(h.parseSalary('-5')));
  assert.ok(Number.isNaN(h.parseSalary('0')));
  assert.ok(Number.isNaN(h.parseSalary('99999999999')));
});

test('validateCandidate and passwordRules', () => {
  assert.deepEqual(h.validateCandidate({name: 'Ana Varga', email: 'ana@example.com', jobId: 'j1'}), {});
  assert.deepEqual(Object.keys(h.validateCandidate({name: '', email: 'x', jobId: ''})).sort(), ['email', 'jobId', 'name']);
  assert.equal(h.passwordRules.every((r) => r.test('Abcdef12')), true);
  assert.equal(h.passwordRules.every((r) => r.test('abcdef')), false);
});

test('stageCounts includes zero stages and every candidate once', () => {
  const c = h.stageCounts([{stage: 'applied'}, {stage: 'applied'}, {stage: 'hired'}, {stage: 'rejected'}]);
  assert.deepEqual(c, {applied: 2, screen: 0, interview: 0, offer: 0, hired: 1, rejected: 1});
});
