/* Pure scheduling helpers for Clinic Link (demo data only). */
function hashStr(s) {
  let h = 2166136261;
  for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** 16 half-hour slots from 09:00 to 16:30 UTC. A few are taken per day and clinician, plus any already booked. */
function daySlots(day, staffId, booked) {
  const seed = hashStr(`${day}:${staffId}`);
  return Array.from({length: 16}, (_, i) => {
    const h = 9 + Math.floor(i / 2);
    const m = i % 2 ? '30' : '00';
    const start = `${day}T${String(h).padStart(2, '0')}:${m}:00.000Z`;
    const taken = (seed >> (i % 16)) % 4 === 0 && i % 3 === 0;
    return {start, available: !taken && !booked.includes(start)};
  });
}

function validateIntake({reason, consent}) {
  const e = {};
  if (String(reason || '').trim().length < 10) e.reason = 'Describe the reason in at least 10 characters';
  else if (!consent) e.consent = 'Accept the demo terms to continue';
  return e;
}

function canCancel(start, now) { return new Date(start).getTime() - new Date(now).getTime() >= 2 * 3600000; }
function visitMinutes(services) { return services.reduce((a, s) => a + s.minutes, 0); }

module.exports = {daySlots, validateIntake, canCancel, visitMinutes};
