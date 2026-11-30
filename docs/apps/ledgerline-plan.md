# Ledgerline ERP: plan and notes

Fictional company: Harbor & Pine Supply Co., a mid-size wholesale distributor with retail customers. Story: `Apps/Ledgerline ERP` (Default, Phone, Tablet, Desktop, SignIn, Live, ControlRoom). Everything is simulated and in memory; demo data, not real accounting or financial advice.

## Screen map
| Area | Screens |
| --- | --- |
| Sign in (outside the shell) | Sign in (email, PasswordField, MaskedField, remember-me Switch, SSO-style buttons, lockout with Countdown after 3 tries), two-step OTP, forgot password (Stepper, password rules), workspace picker (Carousel, SegmentedList) |
| Home | Overview (KPIs, alerts, live charts, activity, presence), Control room (futurist wall-board), Tasks (checklist, WeekStrip, deliveries, Calendar) |
| Finance | Cash flow, Receivables (ageing), Payables, Invoices (search, filters, swipe, pagination), Bank. Details: invoice, bill, bank transaction |
| Operations | Stock, Orders, Purchasing, Suppliers, Sites. Details: product, order, purchase order, supplier, warehouse |
| People | Customers, Pipeline, Team. Details: customer, new customer, employee, lead |
| Admin | Ledger (accounts, journal, audit log), Reports, Close, Users, Settings. Details: account, journal entry, new journal entry, report, role |
| Global | Command palette, notifications side sheet, account menu, preferences, help tour, activity log, Live / Paused, speed, Simulate burst, Reset demo data (confirm) |

## Architecture
- `sim-core.js` is a pure, seeded engine (`tick(state, seed, n)`, 15 simulated minutes per step, rng derived from `seed + step`). Money is integer cents, ids come from counters in the state, every collection is bounded, every stock and cash movement posts a balanced journal entry.
- `store.tsx` owns the state above the shell (the shell has no global slot and mounts one section at a time): login gate, driver (`setInterval` only while Live and the tab is visible), scoped toasts, overlays. `App.tsx` renders the overlays as siblings of `AppShell`; every `Page` registers the shell navigation so the palette and the notification sheet can navigate.
- Toasts are `{screen, msg, undo?}`; Undo reverts exactly its own action (approve invoice, adjust stock, create customer) and does nothing, with a message, when the record changed.
- No wall clock is read except `Date.now()` in the sign-in handler that starts the lockout (the library `Countdown` also reads it itself).

## Engine invariants (tested in `sim-core.test.js`)
Determinism and chunking (`tick(s, a+b)` equals `tick(tick(s, a), b)`), no input mutation, trial balance balanced and every entry balanced, accounts are integers, inventory valuation equals the sum of lots equals ledger account 1200, receivables buckets sum to the ledger and to open balances, payables equal the ledger, cash never negative, stock never negative and never below reserved, legal order transitions, monotonic ids, refunds return exactly the amount paid with the remainder on the last line, PO over-receipt refused, closed periods locked, month close needs a clean checklist, bounded collections over 4000 steps, and a fuzz run mixing ticks with user actions and bad inputs (NaN, Infinity, 1e999, negatives, strings, null).

## Component coverage
`node scripts/apps-coverage.mjs --app ledgerline` writes `docs/apps/ledgerline-coverage.md` (component by screen file) from the imports; `--check` fails when a component is neither imported nor exempt. Exempt: NavigationBar, WideNavigationRail, NavigationDrawer (rendered by AppShell), ChartTooltip (rendered by the shared ScrubStrip under the candlestick chart). `OutsideFuturist` is a story-only frame and is listed as a helper in the script.

## Library gaps and notes
- `MaskedField` has no tax-id or EIN format; the sign-in uses `zipUS` for a branch code.
- `OTPInput` logs `Invalid style property "direction"` on web (already known).
- `AppSection.badge` is static, so there are no derived section badges; live counts are shown in screens.
- The shell mounts one section at a time, so global overlays and the driver live above `AppShell`.

## pr-debt
See the PR description.
