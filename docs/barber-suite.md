# Barber Suite data engine

The flagship sample app "Barber Suite" (`src/apps/barbershop`, story title `Apps/Barber Suite`): the data engine, and the client UI that sits on it.
The first half of this page covers the engine: six invented barbershop tenants, a deterministic generator, the pure read functions a UI needs, and the tests that hold them honest. The [UI section](#ui) at the end covers the client view.
Everything is invented, English, ASCII only. Money is integer minor units and never carries a currency symbol: formatting happens at render time through `Intl`.

## Files

| File | What it is |
| --- | --- |
| `features/engine/model.js` (+ `.d.ts`) | Enums, the appointment status machine, money helpers, time zone helpers, the entity and foreign key catalogue |
| `tenants/index.js` (+ `.d.ts`) | Registry of the six shops, name pools, products, holidays |
| `tenants/<slug>/index.js` (+ `.d.ts`) | One shop as data (`old-mill`, `neon-fade`, `gilded-chair`, `corner-cuts`, `beard-blade-lab`, `studio-nine`) |
| `features/engine/generate.js` (+ `.d.ts`) | `generateTenant(slug, opts)`, `generateAll(opts)`, `createWorld(opts)` (lazy per tenant) |
| `features/engine/queries.js` (+ `.d.ts`) | Pure read functions: availability, conflicts, fees, price chain, KPIs, segments, reconciliation, agendas |
| `features/engine/*.test.js`, `profiles/**/*.test.js` | `node:test` suites found by `pnpm test` |
| `features/engine/ui-core.js` (+ `.d.ts`, `.test.js`) | Pure glue for the UI: first bookable day, slot merge across barbers, quote, conflict check, cancellation preview, day ribbon bands, snap, queue position |
| `features/engine/engine-smoke.ts` | Type-checks the hand-written `.d.ts` files by using them like a screen would |

The package is CommonJS (`package.json` has `{"type": "commonjs"}`), like the Ledgerline engine, so the same files run under `node --test` and import from TypeScript.

## Regenerate and use

```js
const gen = require('./generate');
const q = require('./queries');

const world = gen.createWorld({});           // nothing is built yet
const ds = world.get('old-mill');            // one tenant, built on first use, then memoised
const all = gen.generateAll({});             // all six, for tests and tooling
const big = gen.generateTenant('studio-nine', {window: 'large'});

q.availableSlots(ds, {membershipId, durationMin: 30, dayKey: ds.meta.nowDay});
```

Options: `window` is `'default'` (6 months back, 3 months ahead) or `'large'` (12 back, 3 ahead, 1500 clients in total instead of 900); `anchor` is an ISO date or epoch ms (default `2026-06-15T09:00:00.000Z`, the shared fixed anchor); `seed` is any string (default `barber-suite`).
The same options always give a byte-identical dataset. Nothing reads the real clock or `Math.random`.

"Now" is the single anchor instant. Everything before it is history, everything after it is booked ahead. The anchor is a Monday at 09:00 UTC, when most of the six shops are closed or not yet open, so there is no in-service visit at the default anchor; pick another anchor (for example `2026-06-17T20:20:00.000Z`) to see a live day.
**Datasets are immutable.** `queries.js` memoises its indexes per dataset object (a `WeakMap`), so a dataset must never change after its first query: a mutated row would leave a stale index and silently wrong answers. A UI keeps its own changes (new bookings, cancellations) as an overlay next to the dataset and feeds them back as `holds` or `excludeId`.

## What the engine models

51 tables: the 49 entities of the study plus `payout` and `price_agreement`. Every table is a flat array of plain objects on the dataset (`ds.appointments`, `ds.paymentLines`, ...); `model.ENTITIES` lists them and `model.FOREIGN_KEYS` lists every reference, and the integrity test resolves all of them.

```mermaid
erDiagram
    SHOP ||--o{ MEMBERSHIP : "staff"
    SHOP ||--o{ CHAIR : "chairs and basins"
    SHOP ||--|| SHOP_THEME : "brand data"
    SHOP ||--o{ CANCELLATION_POLICY : "versions"
    SHOP ||--o{ BUSINESS_HOURS : "opens"
    SHOP ||--o{ HOLIDAY : "closed on"
    SHOP ||--|| SUBSCRIPTION : "pays"
    SUBSCRIPTION ||--o{ SUBSCRIPTION_INVOICE : "bills"
    PERSON ||--o{ MEMBERSHIP : "works as"
    MEMBERSHIP ||--o{ WORK_SCHEDULE_SLOT : "works"
    MEMBERSHIP ||--o{ TIME_OFF : "blocks"
    MEMBERSHIP ||--o{ SERVICE_PRICE : "overrides"
    SHOP ||--o{ SERVICE : "sells"
    SHOP ||--o{ PRICE_RULE : "adjusts"
    SHOP ||--o{ BUNDLE : "sells packs"
    SHOP ||--o{ CUSTOMER : "knows"
    CUSTOMER ||--o{ APPOINTMENT : "books"
    MEMBERSHIP ||--o{ APPOINTMENT : "serves"
    CHAIR ||--o{ APPOINTMENT : "occupies"
    APPOINTMENT ||--|{ APPOINTMENT_ITEM : "contains"
    APPOINTMENT ||--o{ STATUS_HISTORY : "changes"
    APPOINTMENT ||--o| APPOINTMENT_FEE : "may incur"
    APPOINTMENT ||--o| REVIEW : "rated by"
    APPOINTMENT ||--o{ REMINDER : "reminds"
    RECURRENCE_SERIES ||--o{ APPOINTMENT : "materialises"
    RECURRENCE_SERIES ||--o{ RECURRENCE_EXCEPTION : "skips"
    CUSTOMER ||--o{ WAITLIST_ENTRY : "waits"
    WAITLIST_ENTRY ||--o{ WAITLIST_OFFER : "is offered"
    APPOINTMENT ||--o| PAYMENT : "paid by"
    SALE ||--o| PAYMENT : "paid by"
    PAYMENT ||--o{ PAYMENT_LINE : "split into"
    PAYMENT ||--o| TIP : "adds"
    PAYMENT ||--o{ REFUND : "reversed by"
    PAYMENT_LINE }o--|| PAYOUT : "settled in"
    SHOP ||--o{ PRODUCT : "stocks"
    PRODUCT ||--o{ STOCK_MOVEMENT : "moves"
    SALE ||--|{ SALE_LINE : "contains"
    SHOP ||--o{ CLUB_PLAN : "offers"
    CLUB_PLAN ||--o{ CLUB_MEMBERSHIP : "joined by"
    CLUB_MEMBERSHIP ||--o{ CLUB_USAGE : "consumes"
    CLUB_MEMBERSHIP ||--o{ CLUB_CHARGE : "billed"
    MEMBERSHIP ||--o| COMMISSION_RULE : "estimate rule"
    COMMISSION_PERIOD ||--o{ COMMISSION_LINE : "lists (estimate)"
```

Conventions:

- Instants are UTC epoch milliseconds. Each tenant has one IANA zone; local times of day (working hours, a series start) are minutes from local midnight, so 9:00 stays 9:00 across a DST change. Local day buckets come from `Intl.DateTimeFormat` (`model.localDayKey`, `model.zonedToUtc`).
- Money is an integer in minor units (`*Cents`), percentages are integer basis points (`*Bps`). One rounding primitive: `model.roundDiv` (half up). Remainders of a split stay with the shop (`model.allocate`).
- Items snapshot the name, price and duration at booking, so a later catalogue change never moves a past total. The cancellation policy version in force at booking is stored on the appointment.
- IDs come from monotonic per-tenant counters and are prefixed with the tenant code (`om_ap12`).

### Appointment status machine

`proposed -> confirmed | cancelled`, `confirmed -> in_service | no_show | cancelled`, `in_service -> done`, `no_show -> confirmed` (manual correction, logged), `done` and `cancelled` are terminal. `done -> cancelled` does not exist: cancelling afterwards is a refund. `arrivedAt` is a timestamp, not a status. Only `cancelled` and `no_show` free the barber and the chair.

## Glossary

| Term | Meaning in this engine |
| --- | --- |
| tenant / shop | One barbershop with one location and one currency |
| barber | A staff member with the `barber` role (the study also says professional) |
| operating model | `solo`, `team` or `cooperative` (chair renters) |
| chair | A bookable resource; a basin is a second resource kind used by Studio Nine |
| service, add-on, bundle | A catalogue item; an extra that fits the same slot; a pack of visits with a validity |
| list price, per-barber price | Catalogue price; a barber's own price for a service |
| price rule | A discount or surcharge with weekdays, a time band, a priority and a mandatory end date |
| client price agreement | A per-customer percent or fixed price, with a reason |
| working hours / shop hours | A barber's slots; the shop's opening intervals (lunch is a gap) |
| time off | A block with a reason (day off, vacation, course, lunch, other) |
| slot step, slot hold | 15 minute grid; a 5 minute hold while a client decides (transient, not a table) |
| standing appointment | A recurrence series (weekly, biweekly, every 3 weeks, monthly by weekday) |
| proposed appointment | Holds a date until the client confirms or the proposal expires |
| waitlist, offer | Clients waiting for a day range; an offer of a freed slot to the first in line |
| walk-in | A visit without a booking; also a customer without an account |
| cancellation policy | Free cancellation deadline, fee (fixed or percent), deposit cap, repeat no-show rule; versioned |
| deposit, no-show fee | Held at booking (at most 50 percent); charged on a late cancellation or no-show |
| split payment | One payment settled with two methods (cash and card) |
| payment line, payout | The allocation of a payment to the shop or a barber; a daily settlement per beneficiary |
| tip | Separate from the bill, goes to the barber, never in a commission base |
| refund | Reverses part of the bill; needs a reason |
| club plan, club membership | A monthly subscription covering visits with a quota; the customer's enrolment |
| quota | Visits covered per month; consumed when the visit is `done`; does not roll over |
| past due, dunning | A failed charge and its retry, suspend and close timeline |
| MRR | Sum of the price snapshots of `active` club memberships |
| segment | Computed from facts, never stored: new, loyal, at risk, lost (lapsed), high value (VIP) |
| commission estimate | A preview of what a barber would earn; not a ledger |

## Invariants (asserted over every tenant)

`integrity.test.js` checks these on the default window of all six tenants. The checks use their own hours, overlap, rounding and replay code, not the generator's.

1. Referential integrity: every foreign key resolves, ids are unique across tenants.
2. No overlapping active appointments per barber, per chair, per basin.
3. Every appointment is inside shop hours and the barber's work slot, outside time off and holidays.
4. Legal status transitions in every history; `done` is never followed by `cancelled`; a done visit has one payment, a no-show or cancelled one has none.
5. Money is always an integer; no currency symbol is stored.
6. Items add up to the total; payments, split tenders, lines, tips, refunds and payouts reconcile to the cent; a payout is never before its settlement.
7. Commission estimate: one line per paid appointment, base excludes the tip, a refund reverses it, a closed period is frozen and closes after it ends.
8. Snapshots: changing the catalogue leaves booked prices unchanged.
9. Price chain: one winning rule per item, every rule has an end date, club items cost 0 and consume at `done` only, bundle balances match their uses.
10. Cancellation: free before the deadline with the deposit refunded; fee never above the policy cap or the price; deposit at most 50 percent; a fee needs a prior notice; the first no-show of a clean client is waived; two no-shows in 90 days make a deposit mandatory.
11. Club: legal transitions, dunning (retry every 3 days, suspended at 10, closed at 30), quota never exceeded, nothing consumed while not active.
12. Past due and MRR: the shop subscription is `past_due` from the first failed charge; MRR equals the active snapshots; churn is in basis points.
13. Stock never negative, moving weighted average replayed exactly, count adjustments carry a reason, low stock is `stock <= minStock`.
14. Waitlist: offers respect the day range, barber, duration and window (30 minutes, 10 when the slot is within 24 hours); an expired offer passes to the next in line; one open offer per slot; a booked client leaves other queues; only cancellations free a slot.
15. Recurrence: at most 8 future occurrences within 90 days, local start time kept, a holiday makes an exception (never a double booking), one live series per customer, barber, weekday and time.
16. Reviews only on `done` visits, rating 1 to 5, 24 hour edit window, public name is first name plus month.
17. Segments partition as documented (`at_risk` and `lost` are exclusive); local day buckets follow the zone with a DST change inside every window; the whole dataset is ASCII; the dataset is deterministic.

The hand-computed fixtures in `queries.test.js` (availability, conflicts, fees, price chain, KPIs, segments, reconciliation, waitlist, agendas) are small datasets whose answers were worked out on paper, not derived from the generator.

## Archetypes

| Shop | City, zone, currency | Barbers | Hours | Model | Notes |
| --- | --- | --- | --- | --- | --- |
| Old Mill Barbers | Millbrook, America/New_York, USD | 4 | Tue-Sat 9-18 | team | Classic; high walk-in share; 1 club plan; a fee change inside the window (two policy versions) |
| Neon Fade Studio | Eastgate, America/Chicago, USD | 5 + manager + front desk | Mon-Sat 10-21 | team | Urban; highest no-show rate; deposit on online bookings; subscription past due |
| The Gilded Chair | Hallworth, Europe/London, GBP | 4 + front desk | Tue-Sat 10-19 | team | Premium; 24 hour free cancellation; mandatory 50 percent deposit; no walk-ins; unlimited club tier |
| Corner Cuts and Co | Westbrook, America/Toronto, CAD | 3 | Mon-Fri 8-17, Sat 8-14 | solo | Family; kids cuts; a pack of five; standing appointments for 14 percent of clients |
| Beard and Blade Lab | Northhaven, Europe/Berlin, EUR | 4 | Tue-Sat 11-20 | cooperative | Chair renters; highest add-on and product attach; subscription once recovered after a failed charge |
| Studio Nine Unisex | Southport, Australia/Sydney, AUD | 5 + manager + front desk | Tue-Sun 9-19 | team | Colour and treatments; two wash basins contended by every service; 12 percent standing appointments |

Each tenant also carries a `theme` block (seed, variant, shape language, type emphasis, imagery, hero, motion) as data only. The theme mapping is applied by the UI change, not here.
Every tenant has a DST change inside the default window (March in the northern zones, April in Sydney), and at least 6 holidays.

## Volumes and budgets (default window)

About 15.8 thousand appointments (6 months back, 3 ahead), 900 clients, 25 barbers, 14 thousand payments, 4.7 thousand reviews, 2.4 thousand notifications (last 90 days, bounded at 400 per tenant). Large window: 1500 clients, about 12 months of history.
Generation of all six tenants costs about 2 seconds of CPU on a developer laptop; the test asserts a 6 second CPU ceiling. The serialised default dataset is about 34 MB and the test caps it at 40 MB. A UI should build only the active tenant (`createWorld().get(slug)`).

Realism: weekday weights (Saturday peak, Monday low), hour curves with a lunch dip and an afternoon peak (evening for Neon Fade), repeat visits with a lognormal interval, no-show 6.5 percent overall (3.3 to 9.7 percent by archetype), cancellation 6.8 percent of appointments (54 percent of them inside the free window), tips on 40 percent of payments (median 15 percent of the bill), split payments on 15 percent, review rating mix 58, 26, 9, 4, 4 percent for 5 to 1 stars (reviews on 37 percent of done visits), club members 8 to 15 percent of the clients with an account. These are the measured values of the default window.

## Simulated, preview, omitted

| | What |
| --- | --- |
| Simulated | Everything in the dataset: bookings and their lifecycle, payments (recorded, not processed), payouts as a ledger with dates, club charges and dunning, shop subscription invoices, reminders and notifications as structured rows (kind plus ids, no prose), campaigns with consent-only audiences |
| Preview | Commission rows are an ESTIMATE (`estimate: true`), never a ledger: percent of the charged price, tip excluded, refund reverses it, chair rent is a read-only line that is never deducted from a service |
| Omitted | Real payment providers, login and second factor, fiscal data, privacy requests, push subscriptions, audit trail, import, supplies and assets, loyalty points, gift cards, referrals, chains and units, public API, white label |

Known simplifications: platform fee is always 0 (the platform only records payments); the payout day is settlement plus 2 days for card and 0 for cash; a bundle purchase has no payment row (its price is stored on the balance); the 5 minute slot hold lives in the engine call (`holds` in `availableSlots`), not in a table.

## UI

The client view and the barber view are built. The barber view has five sections: Today and Week (the day agenda, check-in and no-show with undo), Queue (walk-ins added to the session queue, marked served or left, and the engine waitlist matched to each open gap), Clients (search, a virtualised list, one client's visit history and the notes the barber may read) and Me (working hours and time off, read only; editing is an owner action in a later release). The owner and front desk views still show an honest "coming in the next release" placeholder (themed, no fake screens). The owner view arrives in a later change; it consumes this engine and does not change it.

Barber session state (`profiles/barber/session.js`) lives in memory only: check-ins, no-shows, walk-ins and queue marks are overrides and rows of one undo stack. The dataset is never mutated. The pure view models (`profiles/barber/queue/queueModel.js`, `profiles/barber/clients/clientsModel.js`, `profiles/barber/me/meModel.js`) are tested with `node:test`.

```
src/apps/barbershop/
  BarberSuite.stories.tsx   story 'Apps/Barber Suite' (entry point, stays at the root)
  stories/                  device story objects (one file per device, same title, IDs unchanged): phone.tsx, tablet.tsx, desktop.tsx; support.tsx holds the shared args and play helpers. Not story files: the single stories file imports them.
  tenants/                  index.js (registry), identity.ts (registry of looks), identity-helpers.ts, helpers.js, theme.tsx
    <slug>/                 one folder per shop: index.js (+ .d.ts) data, identity.ts look
  features/
    shell/App.tsx           BarberSuiteApp: role gate, tenant load, shell, switcher sheet, re-skin curtain
    suite/suite.tsx         context, lazy tenant hook with loading/error/ready, the demo client
    engine/                 engine.ts, model, queries, generate, ui-core (+ .d.ts, tests), engine-smoke.ts
    ui/                     ui.tsx, fmt.ts: shared pieces and formatters
  profiles/
    client/                 home/, booking/, visits/, club/, notifications/, you/, shop/, state.ts
    barber/                 Barber.tsx, session.js; agenda/, queue/, clients/, me/
    owner/                  Owner.tsx, ownerModel.js; pulse/, calendar/, crm/, money/, reviews/, studio/
    frontdesk/              placeholder (not built yet)
```

How it works:

- **Lazy tenants.** `generate.js` is a dynamic import; the active tenant is built on first use (about 0.2 s of CPU) and kept for the page lifetime, together with the vendored colour engine of the theme. A switch to a loaded tenant is instant. The screens have loading, error (with Retry) and empty (new client) states; the story control `viewState` forces each.
- **Fixed "now".** The clock is the engine anchor (Monday 2026-06-15 09:00 UTC), when most shops are closed, so the first bookable day falls forward to the next open day (`ui.bookingStart`) and Home says why. The story control `clock` moves it: `late` is 4 hours before the client's next visit (cancelling shows a fee), `live` is 20 minutes into it (the live chair).
- **The dataset is never changed.** Bookings made in a session, cancellations and a scripted rival live in an overlay in the app store and are fed back to the engine as `holds`; availability, conflicts, fees and waitlist matching come from `queries.js`.
- **Tenant theming.** `TenantTheme` nests a `ThemeProvider` with the tenant seed and variant and reads `mode` and `contrast` from the outer theme (the Storybook toolbar), so dark mode and high contrast still work. The variant engine is loaded together with the tenant, so there is no frame of the default scheme. `ThemeProvider` has no per-tenant shape or type prop, so a `ThemeContext` value on top of it swaps `shape` and `typescale`. Each shop is a redesign, not a colour swap: square and caps (Old Mill), big numerals and bouncy springs (Neon Fade), near-neutral with gold rules (Gilded Chair), soft sticker shapes and a bigger base size (Corner Cuts), mono numerals and a spec sheet (Beard and Blade Lab), organic blobs (Studio Nine).
- **Three signature interactions.** The Day Ribbon (drag a chair-shaped pill along the open day; keyboard slider with arrow keys, Home and End; the time list below is the accessible equivalent), the Live Chair (a breathing shape and wavy progress for a visit in progress) and the tenant re-skin curtain (a shape wipe in the new shop's colour; with reduced motion the swap is instant).
- **Booking.** Service, barber (anyone or one), time, review. The review shows the snapshot price with the reason when it differs from the list, the deposit, the cancellation deadline in shop time and a 5 minute hold (`Countdown`, started by the press that enters the step). Confirm is optimistic: the visit appears at once and is rolled back with a "just taken" message and a waitlist offer if the engine finds a conflict. Cancelling shows the fee first, then Undo.

Story controls: `tenant`, `persona` (including `gate`), `device`, `density`, `viewState`, `clock`, `contested`. Play tests cover the booking happy path, a slot conflict then waitlist and an accepted offer, cancelling with a fee and Undo, free cancellation, a persona switch, a tenant switch (a colour variable and a corner radius change), keyboard-only booking and a keyboard visit open and close.

## Left for the next changes

The barber agenda (C), the owner and front desk back office (D), the MDX docs page and design pass (E). They consume this engine; none of them changes it.
