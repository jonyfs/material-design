# SmartGym: gym app example

`Apps/SmartGym` is a fictional gym app built from this library's components. It is inspired by the features of the fitness and gym apps below, not by their branding: no logo, copy or name of another product is used. Sample data is English and invented.

Files: `src/apps/smartgym/` (`App.tsx`, `data.ts`, `state.ts`, `logic.js` with `logic.test.js`, `rules.ts`, `screens/*.tsx`, `SmartGym.stories.tsx`).

## What is implemented

| Section | What the visitor can do |
| --- | --- |
| Today | Membership pass with check-in, recovery score (from rest and load), suggested workout, weekly session goal, next booked class |
| Train | Filter exercises by muscle group, list of templates, open an exercise |
| Exercise (detail) | Simulated auto-tracking (a motion signal is counted into reps), progressive-overload suggestion for the next load, log a set, set history with volume |
| Progress | Training volume total and per exercise, body measurements, before and now photo placeholders |
| Classes | Book a seat, join a waitlist when full, leave or cancel; the first waitlisted member takes a freed seat |
| Community | Feed from friends and coaches, like and unlike |

The pure rules are in `logic.js` and tested with `node:test` (11 cases): weight suggestion, rep counting from a motion signal, booking and waitlist promotion, recovery score, volume.

## Features researched

Source column: **page** = read on the site in this session; **search** = a web search result in this session (vendor or app-store text, not tested); **knowledge** = from general knowledge, not checked in this session.

| # | App | Features worth copying | Source | In SmartGym |
| --- | --- | --- | --- | --- |
| 1 | Motra | Rep counting from smartwatch motion, 470+ exercises detected, AI workouts from past sessions, recovery insights, weight suggestion and progressive overload, community feed | page | Auto-tracking (simulated), recovery, weight suggestion, feed |
| 2 | Strong | Fastest set logging, minimal screens | search | Log a set |
| 3 | Hevy | Social feed with comments and leaderboards, RPE logging, plate calculator | search | Feed and likes (no comments, no plate calculator) |
| 4 | Jefit | Algorithm-built 12-week plan, deep progress analysis, large exercise library | search | Templates, volume by exercise |
| 5 | Fitbod | Session built for you from muscle recovery | search | Suggested workout, recovery score |
| 6 | Freeletics | Bodyweight coaching programs | knowledge | Candidate: no bodyweight program yet |
| 7 | Planet Fitness | Check-in from the app, class schedule | knowledge | Membership pass and check-in |
| 8 | Wellhub | One pass for many gyms, check-in | knowledge | Candidate: multi-club pass |
| 9 | ClassPass | Class booking with credits | knowledge | Class booking (no credits) |
| 10 | Gymdesk member app | Book classes, join a waitlist, moved in when a spot opens | search | Booking and waitlist promotion |
| 11 | Gym Plus | Per-member code for club entry | search | Membership pass |
| 12 | Club OS member app | QR code for check-in, shared access limited | search | Membership pass (QR shown as a placeholder) |
| 13 | Glofox | Booking and member app | search | Classes |
| 14 | Virtuagym | Memberships, payments, access and coaching in one member app | search | Candidate: payments and invoices |
| 15 | Zen Planner | Gym management with add-ons | search | Candidate |
| 16 | PushPress | Gym management, member app | search | Candidate |
| 17 | ProCoach | 1-1 and class sessions, staff assignment, self-booking links | search | Personal training session in Classes |
| 18 | FitPlug | Trainer schedule, trainer matching, progress photos and measurements | search | Measurements and photo placeholders |
| 19 | FitSW | Side-by-side progress photo comparison | search | Before and now (side by side, no slider) |
| 20 | PRO Fitness | Body measurements tracking | search | Measurements |
| 21 | Hapana | Automated waitlists for full classes | search | Waitlist promotion |
| 22 | WellnessLiving | Automated waitlists | search | Same as Hapana |
| 23 | Strava | Activity feed and kudos | knowledge | Feed and likes |
| 24 | Peloton | Live classes and leaderboards | knowledge | Candidate: live class |
| 25 | Nike Training Club | Guided programs by goal | knowledge | Candidate: guided program |

Sources of the search results: Jefit and Hevy comparison pages, the Gymdesk, Club OS, Hapana, WellnessLiving, ProCoach, FitPlug, FitSW and PRO Fitness pages. Several are vendor-written, so their claims are weighed as marketing.

## Candidates for the next round

- Bodyweight coaching program (Freeletics), guided programs (Nike Training Club).
- Multi-club pass (Wellhub) and payments and invoices (Virtuagym, Zen Planner).
- Plate calculator and comments on feed posts (Hevy).
- A real side-by-side photo slider (FitSW).
- Rest timer between sets (Strong).

## Not done, on purpose

- No real sensor: auto-tracking is a deterministic signal, so the app runs the same way in every test.
- No real payments, accounts or uploads. Photos are placeholders.
- Native: as with the other apps, this was verified on the web only.
