/* Pure scoring and spaced-repetition helpers for Lingo Lane (invented language, demo data). */

function normalize(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(); }

function checkAnswer(input, answers) {
  const v = normalize(input);
  return v !== '' && answers.some((a) => normalize(a) === v);
}

function xpFor(correct, total, streakDays) {
  const bonus = correct === total && total > 0 ? 20 : 0;
  const streakBonus = correct > 0 ? Math.min(25, Math.max(0, streakDays - 1) * 5) : 0;
  return correct * 10 + bonus + streakBonus;
}

/** Leitner boxes 1..5. */
function nextBox(box, correct) { return correct ? Math.min(5, box + 1) : 1; }
function intervalDays(box) { return [1, 2, 4, 8, 16][Math.min(5, Math.max(1, Math.round(box || 1))) - 1]; }
function isDue(card) { return card.due <= 0; }

function sortRows(rows, key, dir) {
  const sign = dir === 'asc' ? 1 : -1;
  return [...rows].sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * sign);
}

module.exports = {normalize, checkAnswer, xpFor, nextBox, intervalDays, isDue, sortRows};
