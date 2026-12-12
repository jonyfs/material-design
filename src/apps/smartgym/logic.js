'use strict';
/* Pure rules of SmartGym. No React, no clock: every input is passed in, so the tests are exact. */

/** Progressive overload: next load for a set, from the last set's weight and reps against a target rep count. */
function suggestWeight(last, target) {
  if (!last) return {weightKg: null, change: 'start'};
  if (last.reps >= target + 2) return {weightKg: last.weightKg + 2.5, change: 'up'};
  if (last.reps >= target) return {weightKg: last.weightKg, change: 'hold'};
  if (last.reps < target - 2) return {weightKg: Math.round(last.weightKg * 0.95 * 2) / 2, change: 'down'};
  return {weightKg: last.weightKg, change: 'hold'};
}

/**
 * Rep counting from a motion signal (acceleration magnitude per sample, as a watch sensor reports it).
 * A rep is a local maximum above `threshold`; a peak within `minGap` samples of the previous one is the same movement.
 */
function countReps(samples, {threshold, minGap}) {
  let reps = 0;
  let last = -Infinity;
  for (let i = 1; i < samples.length - 1; i++) {
    const v = samples[i];
    if (v > threshold && v >= samples[i - 1] && v > samples[i + 1] && i - last >= minGap) {
      reps++;
      last = i;
    }
  }
  return reps;
}

/** Books a seat for `member`. A full class takes the member to the waitlist. Booking twice changes nothing. */
function bookClass(cls, member) {
  if (cls.booked.includes(member) || cls.waitlist.includes(member)) return cls;
  if (cls.booked.length < cls.capacity) return {...cls, booked: [...cls.booked, member]};
  return {...cls, waitlist: [...cls.waitlist, member]};
}

/** Cancels `member`. The first person on the waitlist takes the freed seat. */
function cancelClass(cls, member) {
  const booked = cls.booked.filter((m) => m !== member);
  const waitlist = cls.waitlist.filter((m) => m !== member);
  if (booked.length < cls.booked.length && waitlist.length > 0 && booked.length < cls.capacity) {
    return {...cls, booked: [...booked, waitlist[0]], waitlist: waitlist.slice(1)};
  }
  return {...cls, booked, waitlist};
}

/**
 * Recovery score, 0 to 100. Rest days since the last session add up to 20 points each (capped);
 * every session in the last three days takes 10 points off.
 */
function recoveryScore({lastSessionDay, today, sessionDays}) {
  const daysSince = Math.max(0, today - lastSessionDay);
  const recent = sessionDays.filter((d) => today - d >= 0 && today - d <= 2).length;
  const score = Math.min(100, 40 + daysSince * 20) - recent * 10;
  return Math.max(0, Math.min(100, score));
}

/** Training volume: the sum of weight times reps over the logged sets. */
function weeklyVolume(sets) {
  return sets.reduce((sum, s) => sum + s.weightKg * s.reps, 0);
}

/**
 * A deterministic motion signal for one set of `reps` reps, 40 samples per rep, in the same shape a watch sensor reports.
 * The app uses it to simulate auto-tracking without a device (the sample app never reads a real sensor).
 */
function simulatedSetSamples(reps) {
  return Array.from({length: reps * 40}, (_, i) => Math.sin((i / 40) * 2 * Math.PI) * 0.8 + 1);
}


/** Logs the last tracked set for an exercise and consumes it, so a second press needs a new tracked set. */
function logTrackedSet(state, exerciseId, weightKg) {
  const t = state.lastTracked;
  if (!t || t.exerciseId !== exerciseId) return state;
  const sets = state.logs[exerciseId] ?? [];
  return {...state, logs: {...state.logs, [exerciseId]: [...sets, {weightKg, reps: t.reps}]}, lastTracked: null};
}

module.exports = {logTrackedSet, suggestWeight, countReps, bookClass, cancelClass, recoveryScore, weeklyVolume, simulatedSetSamples};
