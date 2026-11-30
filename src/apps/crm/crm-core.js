/* Pure CRM logic for "Deal Desk": stage moves, forecast, funnel, filters, pagination and form validation. */

const OPEN = ['lead', 'qualified', 'proposal', 'negotiation'];
const STAGES = [...OPEN, 'won', 'lost'];
const LABEL = {lead: 'Lead', qualified: 'Qualified', proposal: 'Proposal', negotiation: 'Negotiation', won: 'Won', lost: 'Lost'};
const PROB = {lead: 0.1, qualified: 0.25, proposal: 0.5, negotiation: 0.75, won: 1, lost: 0};

/** Next stage on the happy path, or null when the deal is closed. */
function advance(stage) {
  const i = OPEN.indexOf(stage);
  if (i < 0) return null;
  return i === OPEN.length - 1 ? 'won' : OPEN[i + 1];
}

/** Previous stage, or null at the start. A lost deal is reopened as a lead. */
function retreat(stage) {
  if (stage === 'won') return 'negotiation';
  if (stage === 'lost') return 'lead';
  const i = OPEN.indexOf(stage);
  return i > 0 ? OPEN[i - 1] : null;
}

function moveStage(deals, id, to) {
  if (!deals.some((d) => d.id === id)) return deals;
  return deals.map((d) => (d.id === id ? {...d, stage: to} : d));
}

/** Probability-weighted value of the open pipeline. Amounts are integer cents, so the result is rounded to a whole cent. */
function weighted(deals) {
  const sum = deals.reduce((s, d) => s + d.amount * (OPEN.includes(d.stage) ? PROB[d.stage] : 0), 0);
  return Math.round(sum);
}

/** Cumulative funnel: a deal counts in every stage it has reached. Lost deals are left out. */
function funnel(deals) {
  const path = [...OPEN, 'won'];
  return path.map((s, i) => ({
    label: LABEL[s],
    value: deals.filter((d) => d.stage !== 'lost' && path.indexOf(d.stage) >= i).length,
  }));
}

/** Percent of closed deals that were won; 0 when nothing is closed. */
function winRate(deals) {
  const won = deals.filter((d) => d.stage === 'won').length;
  const lost = deals.filter((d) => d.stage === 'lost').length;
  return won + lost === 0 ? 0 : Math.round((won / (won + lost)) * 100);
}

/** One page of items (1-based, clamped). An empty list still has one page. */
function paginate(items, page, size) {
  const n = Math.max(1, Math.floor(size) || 1);
  const pageCount = Math.max(1, Math.ceil(items.length / n));
  const p = Math.min(pageCount, Math.max(1, Math.floor(page) || 1));
  const start = (p - 1) * n;
  const slice = items.slice(start, start + n);
  return {items: slice, page: p, pageCount, from: slice.length ? start + 1 : 0, to: start + slice.length};
}

function filterDeals(deals, {stage, owner, query} = {}) {
  const q = (query || '').trim().toLowerCase();
  return deals.filter((d) =>
    (!stage || d.stage === stage) && (!owner || d.owner === owner) &&
    (!q || `${d.name} ${d.company} ${d.owner}`.toLowerCase().includes(q)));
}

/** Stable sort by a key ('amount' | 'name' | 'close'); returns a new array. */
function sortDeals(deals, key, dir = 'asc') {
  const sign = dir === 'desc' ? -1 : 1;
  return deals
    .map((d, i) => [d, i])
    .sort(([a, i], [b, j]) => {
      const x = a[key], y = b[key];
      const cmp = typeof x === 'string' ? x.localeCompare(y) : x - y;
      return cmp * sign || i - j;
    })
    .map(([d]) => d);
}

function countLabel(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }

/** Hand-offs between teams: deals whose source team differs from the owning team. */
function teamFlows(deals) {
  const map = new Map();
  for (const d of deals) {
    if (d.sourceTeam === d.ownerTeam) continue;
    const k = `${d.sourceTeam}>${d.ownerTeam}`;
    map.set(k, (map.get(k) || 0) + 1);
  }
  const links = [...map].map(([k, value]) => { const [from, to] = k.split('>'); return {from, to, value}; });
  return {nodes: [...new Set(links.flatMap((l) => [l.from, l.to]))], links};
}

/** Open pipeline value per company, largest first. */
function packByCompany(deals) {
  const map = new Map();
  for (const d of deals) if (OPEN.includes(d.stage)) map.set(d.company, (map.get(d.company) || 0) + d.amount);
  return [...map].map(([label, value]) => ({label, value})).sort((a, b) => b.value - a.value);
}

/** Label for a task due `offset` days from today (negative = overdue). */
function taskDue(offset) {
  if (offset < 0) return `Overdue by ${countLabel(-offset, 'day')}`;
  if (offset === 0) return 'Due today';
  if (offset === 1) return 'Due tomorrow';
  return `Due in ${offset} days`;
}

/** Integer cents from text like "1,250.50"; NaN unless positive, at most two decimals and at most 1,000,000,000 dollars. */
function parseAmount(text) {
  const t = String(text ?? '').replace(/[$,\s]/g, '');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(t)) return NaN;
  const cents = Math.round(Number(t) * 100);
  return cents > 0 && cents <= 100000000000 ? cents : NaN;
}

/** Field errors for the new-deal form; an empty object means it can be saved. */
function validateDeal({name, company, amount}) {
  const e = {};
  if (String(name ?? '').trim().length < 2) e.name = 'Enter a deal name of at least 2 characters';
  if (!String(company ?? '').trim()) e.company = 'Choose or type a company';
  if (!(parseAmount(amount) > 0)) e.amount = 'Enter an amount above zero';
  return e;
}

module.exports = {OPEN, STAGES, LABEL, PROB, advance, retreat, moveStage, weighted, funnel, winRate, paginate, filterDeals, sortDeals, countLabel, teamFlows, packByCompany, taskDue, parseAmount, validateDeal};
