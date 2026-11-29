/* Pure care-schedule, vaccine, booking, shop and upload logic for Paw Pal. Days are offsets from the fixed anchor day (0 = today). */
const round2 = (n) => Math.round(n * 100) / 100;

/** A task repeats every `every` days starting on day `start`. */
function occursOn(task, day) { return day >= task.start && (day - task.start) % task.every === 0; }

function tasksOn(tasks, day, done) {
  return tasks.filter((t) => occursOn(t, day)).sort((a, b) => a.time.localeCompare(b.time))
    .map((t) => ({...t, done: !!done[`${t.id}@${day}`]}));
}

function toggleDone(done, id, day) {
  const key = `${id}@${day}`;
  if (done[key]) { const {[key]: _gone, ...rest} = done; return rest; }
  return {...done, [key]: true};
}

/** `last` is the day of the last shot; the next one is due `interval` days later. */
function vaccineStatus(last, interval, today) {
  const due = last + interval;
  const daysLeft = due - today;
  return {due, status: daysLeft < 0 ? 'overdue' : daysLeft <= 30 ? 'soon' : 'ok', daysLeft};
}

/** Half-hour slots from 09:00 to 16:30. On today (day 0) slots before `nowHour` are gone. */
function freeSlots(booked, day, nowHour) {
  const out = [];
  for (let h = 9; h < 17; h++) for (const m of ['00', '30']) out.push(`${String(h).padStart(2, '0')}:${m}`);
  return out.filter((t) => !booked.some((b) => b.day === day && b.time === t) && !(day === 0 && Number(t.slice(0, 2)) < nowHour));
}

const CODES = {PAWS10: 0.1};
function shopTotals(cart, code) {
  const subtotal = round2(cart.reduce((n, l) => n + l.price * l.qty, 0));
  if (!cart.length) return {subtotal: 0, shipping: 0, discount: 0, total: 0};
  const discount = round2(subtotal * (CODES[String(code).toUpperCase()] || 0));
  const shipping = subtotal >= 50 ? 0 : 4.9;
  return {subtotal, shipping, discount, total: round2(subtotal - discount + shipping)};
}

/** Applies a promo code. An invalid or empty input never clears a code that is already applied. */
function applyCode(current, input) {
  const code = String(input).trim().toUpperCase();
  if (!code) return {code: current, ok: false, message: 'Enter a code first.'};
  if (!CODES[code]) return {code: current, ok: false, message: 'That code is not valid. Check it and try again.'};
  return {code, ok: true, message: `${code} applied: ${Math.round(CODES[code] * 100)}% off`};
}

function checkUpload(file, maxMB) {
  if (!/\.(pdf|png|jpe?g)$/i.test(file.name)) return 'Choose a PDF or an image (PNG or JPG).';
  if (file.size > maxMB * 1024 * 1024) return `That file is over ${maxMB} MB. Choose a smaller one.`;
  return null;
}

function ageLabel(months) {
  if (months < 24 && months !== 12) return `${months} ${months === 1 ? 'month' : 'months'}`;
  const y = Math.floor(months / 12);
  return `${y} ${y === 1 ? 'year' : 'years'}`;
}

module.exports = {occursOn, tasksOn, toggleDone, vaccineStatus, freeSlots, shopTotals, checkUpload, ageLabel, applyCode, CODES};
