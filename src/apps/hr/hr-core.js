/* Pure hiring logic for "Talent Loop". */

const PATH = ['applied', 'screen', 'interview', 'offer', 'hired'];
const LABEL = {applied: 'Applied', screen: 'Screen', interview: 'Interview', offer: 'Offer', hired: 'Hired', rejected: 'Rejected'};

function advance(stage) {
  const i = PATH.indexOf(stage);
  return i < 0 || i === PATH.length - 1 ? null : PATH[i + 1];
}
function retreat(stage) {
  if (stage === 'rejected') return 'applied';
  const i = PATH.indexOf(stage);
  return i > 0 ? PATH[i - 1] : null;
}

/** Mean of the criteria that were rated (1 to 5); 0 means not rated and is ignored. One decimal. */
function score(r) {
  const v = ['skills', 'communication', 'culture'].map((k) => Number(r?.[k]) || 0).filter((x) => x > 0);
  return v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : 0;
}

function salaryFit([lo, hi], offer) {
  return offer < lo ? 'below' : offer > hi ? 'above' : 'within';
}

/** Two intervals overlap only if they share time: touching ends do not conflict. */
function overlaps(a, b) {
  return a.start < b.start + b.minutes && b.start < a.start + a.minutes;
}

/** Does `slot` clash with an interview of the same interviewer on the same day? `ignoreId` skips one interview. */
function hasConflict(list, slot, ignoreId) {
  return list.some((i) => i.id !== ignoreId && i.interviewerId === slot.interviewerId && i.day === slot.day && overlaps(i, slot));
}

function formatMinutes(m) {
  const t = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

function median(xs) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

function countLabel(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }
function offerRate(accepted, offered) { return offered === 0 ? 0 : Math.round((accepted / offered) * 100); }

/** A finite whole-dollar salary between 1 and 10 million; anything else is NaN. */
function parseSalary(text) {
  const t = String(text ?? '').replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d+)?$/.test(t)) return NaN;
  const n = Number(t);
  return Number.isFinite(n) && n > 0 && n <= 10000000 ? Math.round(n) : NaN;
}

function validateCandidate({name, email, jobId}) {
  const e = {};
  if (String(name ?? '').trim().length < 2) e.name = 'Enter the full name';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(email ?? '').trim())) e.email = 'Enter an email such as name@example.com';
  if (!jobId) e.jobId = 'Choose a role';
  return e;
}

const passwordRules = [
  {label: 'At least 8 characters', test: (v) => v.length >= 8},
  {label: 'A number', test: (v) => /\d/.test(v)},
  {label: 'An uppercase letter', test: (v) => /[A-Z]/.test(v)},
];

function stageCounts(cands) {
  const out = {applied: 0, screen: 0, interview: 0, offer: 0, hired: 0, rejected: 0};
  for (const c of cands) if (c.stage in out) out[c.stage]++;
  return out;
}

module.exports = {PATH, LABEL, advance, retreat, score, salaryFit, overlaps, hasConflict, formatMinutes, median, countLabel, offerRate, parseSalary, validateCandidate, passwordRules, stageCounts};
