# BadgeBudget — Shift Pay Planner

Take-home pay planner for bedside nurses, built for the owner's wife and her unit. Logs shifts +
differentials, shows what a shift is worth *before* it's worked, imports/exports .ics schedules, and
plans toward savings goals. It also carries an anonymous shift-swap board, kept deliberately quiet —
see Positioning.

- **Live:** https://badgebudget.com (custom domain since 2026-09-02). The old
  `https://patrick222-dotcom.github.io/705-v1/` URL 301-redirects there. **Verify deploys against
  badgebudget.com.**
- **Naming:** renamed from ScrubPay on 2026-09-04 (#64), visible strings only — the storage keys, the
  .ics UID scheme and the swap salt still say `scrubpay` on purpose (Invariants 5–7). The `scrubpay.*`
  domains belong to other parties; never present them as ours. Why the name changed:
  `docs/session-2026-09-02-domain-and-naming.md`.
- **Positioning (owner decision, 2026-09-19).** One sentence: **replace NurseGrid for schedule,
  then do the thing NurseGrid never did — tell her what the paycheck will be and whether the goal is
  reachable.** Calendar sync is the *substitution* half (she stops opening NurseGrid); the pay
  estimate and goal planning are the half nothing else on her phone does. Both are single-nurse value
  and need no colleague to adopt anything, which is why they lead.
  **The swap board is an Easter egg, not the growth engine.** It is the one feature that needs a
  critical mass of her unit before it is worth anything, and density has been zero since it shipped;
  Courtney asked for it off entirely. The call is to *quiet its CTAs*, not delete it: the board keeps
  working for anyone holding an invite link, and it stops competing for attention on the first screen
  with the two things that work for one nurse alone. Practical consequences, all load-bearing:
  (a) growth copy and any invite/QR framing lead with sync + paycheck, never with swapping — **and
      that includes the copy with no CTA attached to it**: the `<meta name="description">` search
      snippet and the `<noscript>` fallback both still ended on "runs an anonymous shift-swap board"
      four days after the decision, because the de-emphasis work went looking for buttons. Fixed
      2026-09-23 and pinned by `tests/smoke.mjs` §18;
  (b) `security-00` stops being a ship-blocker and becomes a **promotion-blocker** — the hardening
  session must land before the board is ever re-emphasised or its invite links go out at scale, and
  in-app copy may not call the board anonymous until it does — the last four such strings, the
  post toast `Posted — your unit sees it anonymously.` among them, were removed 2026-09-24 and
  pinned by `tests/smoke.mjs` §19, along with `privacy.html`'s claim that the database enforces
  the anonymity (it enforces the *reveal gate*, which is a different and true thing);
  (c) a lens that scores the app down for under-serving the swap board is scoring against a recorded
  decision — see `docs/council.md` and the council-charter item in `BACKLOG.md`;
  (d) **the NurseGrid host is confirmed (2026-09-28)** — the owner generated a real feed from the
  app (Calendar Settings → Generate Nursegrid Calendar Feed) and it serves from `app.nursegrid.com`,
  which the existing allowlist regex already matched: the guess was right. The regex is deliberately
  **not** narrowed to that exact host yet — one account is one sample, and a narrow pin that misses
  Courtney's subdomain would break the one user this app exists for. Narrow it when a second real
  feed agrees. What "no more need for NurseGrid" still lacks is **one end-to-end sync on a real
  phone**.
  **Corrected 2026-09-29:** this line used to end "everything up to that point is now verified",
  which was one step too generous. That real phone *did* try to sync, and it **failed six times** —
  NurseGrid hands out `webcal://app.nursegrid.com/…`, and `webcal:` is a non-special scheme whose
  `protocol` setter cannot be reassigned to `https:`, so `ical-proxy` rejected every feed with
  `400 https_only`. **No real NurseGrid feed had ever synced** since the subscription shipped on
  2026-09-03. What 09-28 verified was the feed's *host and shape*, not that the app could read it.
  Fixed in the app 2026-09-29 (`normalizeFeedUrl`, pinned by `tests/smoke.mjs` §23); the deployed
  Edge Function still carries the broken line but can no longer be reached by it, because the app is
  its only caller and now normalizes first.
  **The gap closed 2026-09-29 at 11:53 UTC, confirmed by the 09-30 groom: a real NurseGrid feed
  synced end to end on a real phone.** `ics_sync_done {events:3}` → `ics_import_done {added:3}`,
  the device's `session_end` shift count 7 → 10, and `POST 200` twice in the function's edge log
  with **zero 400s**, 3h18m after the fix deployed. So the substitution half of the positioning is
  real, the import stepper's pay-type questionnaire has been driven against a real NurseGrid feed,
  and the owner checked the result on 2026-10-03: **the synced shift is correct** (Wed Oct 14,
  12:15 AM, 12.5h, inferred *Night Shift* — matching NurseGrid's own shift screen side by side), and
  **removals propagate** (he deleted 2 of the 3 shifts in NurseGrid and they left BadgeBudget;
  `ics_sync_result {up_to_date, nursegrid}` at 12:49 UTC, zero `client_error`). Scope of that claim:
  **one shift, one account, owner's eyes** — not a test, and the dollar figure rests on his word
  rather than a probe. Before then this line said "do not upgrade until checked"; the 09-29
  correction above is what over-claiming here looked like.
  **A separate fault survives the fix and is NOT transient:** the first proxy call of a load has
  returned `422 not_a_calendar` on both real sessions (09-28 12:26:32, 09-29 11:53:07), each time
  followed by a retry that succeeded 24s later. Hypothesis (**unverified**): NurseGrid serves an
  HTML interstitial on the first hit. Legible from `client_error` from 2026-09-30 on — see below —
  so read one more real occurrence before building a retry against a guess. `BACKLOG.md` → P2.
  **Since 2026-09-30 a failed sync says why.** `icalFailureDetail` puts the HTTP status and the
  proxy's own `{error}` code in the ring buffer, so the four proxy failures are four distinct
  `client_error` rows instead of supabase-js's one generic sentence. The code is **whitelisted** to
  a short snake_case token, never trusted: an HTML body or a URL in the `error` field degrades to
  the bare status, because the feed URL is a bearer credential (Invariant 13). Pinned by
  `tests/smoke.mjs` §24. This exists because diagnosing the two failures above required the Edge
  Function's edge log, **which retains 24 hours** — the 09-29 groom read it with 4h11m to spare and
  the 09-30 groom with 4h42m. Two consecutive nights one bad night away from losing the evidence.
- **Beyond nurses (owner decision, 2026-10-10).** The nurse positioning above still leads.
  The app broadens through **persona presets on one engine**: Healthcare, Law enforcement,
  Fire & EMS, Other hourly. A persona sets starting values and which cards show. **It is never
  read by the pay math**: every dollar figure still comes from `periodPaycheck`. Union is a
  follow-up question, not a persona. Extra employers are **jobs** (the dormant spine), not
  "sub-accounts". Healthcare and Other hourly ship first on today's math. **Law enforcement and
  Fire & EMS appear only after the configurable work period lands**: on 12-hour schedules today's
  40-hour and 8/80 rules add +4.8% to +16.7% phantom overtime. There is no waitlist.
  **Session 1 shipped 2026-10-10** (`docs/onboarding-funnel-spec.md`): a seven-screen funnel, the
  presets in `@core:begin personas` (Healthcare **is** today's defaults — App's first-run state
  reads it, `tests/core.test.mjs` pins it), and `ob_view`/`ob_answer`/`ob_back`.
  `check_build.mjs` now fails if a wage-core definition so much as names a persona.
  **Session 2 (configurable work period) shipped 2026-10-10** (#168, owner-merged). It adds "only the shifts I mark as overtime" and N hours in a D-day period (7–28,
  straddling paychecks). That makes zero phantom overtime possible on every 12-hour schedule
  probed — the gate on the Law enforcement and Fire & EMS tiles, which are session 5.
  **Session 3 (pay events) shipped 2026-10-12** (#174, owner-merged, LIVE at `97f8e86`; `docs/pay-events-spec.md`):
  a marked shift can pay 2×/2.5×/any 1.5–4×, and court / call-back / report pay is max(worked,
  minimum). Hours a minimum pays but she did not work never count toward overtime (29 CFR
  778.221(b)). Tracking stays
  first-party (`track()` → `events`); PostHog was considered and deferred. Plan and reasons:
  `docs/session-2026-10-10-pay-patterns-and-onboarding.md`; the queue is the first item under
  "Needs a dedicated session" in `BACKLOG.md`.
  **Effective-dated rates shipped 2026-10-20** (#187, owner-merged, LIVE at `a103682`;
  `docs/effective-dated-rates-spec.md`): "New rate from [date]" in Settings, each shift priced by
  the rate on the day it starts.
  **Session 4 (dated pay items) shipped 2026-11-01** (#191, built 2026-10-20, approved by Pat
  2026-11-01 off its before → after card, merged after the deploy branch was brought into it and
  `tests/equality.mjs` re-read 34 identical / 0 unintended / 5 of 5 named against badgebudget.com;
  `docs/dated-pay-items-spec.md`): money that lands in one particular check — longevity, holiday
  cash, a ratification lump — as a `payItems` list on the job, never on a shift, in the pay period
  whose dates hold its date. It never enters that period's overtime (29 CFR 778.209(a)); a "bonus"
  item is withheld at the flat 22% (IRS Pub 15 §7). This is what lets goal math see December and
  January money: `periodPaycheck` carries it. Session 5 (the Law enforcement and Fire & EMS tiles)
  is next.
- **Two goals:** (1) ship a polished app; (2) **meta-goal** — refine a reusable multi-agent
  "development council" process: context preservation between agents, automated fix→re-review
  until every lens scores 8/10, less manual synthesis by the orchestrator, real mobile testing.
  The council became reusable on 2026-09-13 — charter in `docs/council.md`, runnable in
  `.claude/workflows/council.mjs`; before that it lived only in whichever session ran it. Review is
  automated, **fixes are still applied serially by the orchestrator** (workflow scripts have no
  filesystem access, and parallel edits to one 5,800-line file would conflict anyway), so the
  "automated fix→re-review" half of this goal is genuinely unmet.
  Council history lives in `docs/history.md`; the latest full run (2026-09-13 → 16: 56 cells, 85
  confirmed, three doc claims disproved) is in `docs/council-runs/2026-09-13/`.

## Operating committee (owner decision, 2026-10-12)

Pat starts more than he can track, so a chief of staff keeps **one page true:
`docs/cos/now.md`** — at most 3 threads and 3 open decisions, enforced by `scripts/cos_check.mjs` in
the gate. Four seats sit under it, each owning its own files so they never collide in `index.html`:
**CTO** (the only writer of `index.html`; the nightly loop is its hands), **COO** (ops, support,
S1 hotfixes), **Risk & Compliance** (legal pages, migrations, access) and **CFO** (cost, exit
readiness, monthly). Seats run when a trigger fires, not on a timer; the chief of staff re-runs
every cited check before a claim reaches Pat. Charter and approval tiers: `docs/leadership.md`.
The `cos` skill is the chief of staff (`/cos` for a brief, an idea, a decision, or the intro).
**Every session:** the SessionStart hook lists the threads. Work on one ends each commit with a
`Thread: <id>` trailer; work on none is fine and adds one line to `docs/cos/inbox.md`.

## How to talk to me (owner: Pat)

Applies to every session in this repo — nightly loop, council run, ad-hoc, subagent summaries.

- **Be direct. Keep answers short, in everyday language, unless I ask for detail.** No preamble, no
  restating my question, no closing recap — first sentence is the answer or the recommendation. Past
  ~200 words, give the short version and offer the long one. "Explain", "detail", "stress-test",
  "explore" or "vision" are the switches that turn depth on; until one of those, assume I'm
  executing, not studying.
- **Plain words over repo jargon.** This file is dense on purpose, but a *reply* shouldn't be. Say
  "the deploy check" before `check_build.mjs`, "the pay math" before Invariant 3 — name the file or
  invariant once for precision, then keep going in English.
- **Anything I need to do goes in a numbered "Next steps" list at the end.** Max 5, concrete, the
  first one doable right now. Tasks buried in paragraphs get lost.
  **Tag every step with who does it** — start each with **(You)** or **(Me)** — so an action of
  mine is never mistaken for one of his (owner request, 2026-10-03).
- **When there are options, pick one and say why in a sentence.** Don't survey. If you need a decision
  from me, ask at most one clarifying question, and only if you genuinely can't proceed on a stated
  assumption — otherwise state the assumption and keep going.
- **No sycophancy, no validation, no hedging.** Disagree when I'm wrong and say so plainly. If a
  finding is uncertain, say "unverified" and name what would verify it — this repo has been burned by
  confident doc claims that turned out false (three of them in the 2026-09-13 council run).

## Where things are

| Path | What |
|---|---|
| `index.html` | the whole app: CSS, a plain-JS boot script, one Babel-transformed JSX block |
| `pdf.worker.min.js` | pdf.js worker, served same-origin next to `index.html` |
| `CNAME` | `badgebudget.com` — load-bearing, see Deployment |
| `ops.html` | the ops console — a live feedback inbox for the two admins, served at `/ops.html`. In the publish set. Plain JS, no React/Babel/fonts, supabase-js only (same SRI pin as the app — **asserted since 2026-11-20**, not just stated: the gate requires every remote script here to be a row `index.html` also ships, same url and same hash, because this was a second copy of that pin that nothing read and deleting its `integrity` attribute left all 21 checks green). Borrows the app's session (same origin = same localStorage), so it has no auth UI of its own. `noindex`, and deliberately **unlinked from the app** — the gate is `is_ops_admin()` in Postgres, not this page. It renders everything through `textContent` and **that is gated since 2026-11-21** by a parsed walk of its inline script rather than by the one-spelling regex that preceded it (Invariant 8). Its other three page-level clauses — the `noindex`, the key it ships, and the app not referencing it — were whole-file substrings with **no deliberate break between them** until 2026-11-29; a real-shaped `service_role` JWT shipped green past the one that matters, because the literal lives base64-encoded inside the token. Design: `docs/ops-console-scope.md` |
| `privacy.html` | the privacy notice, served at `/privacy.html`. In the publish set. Self-contained — no fonts, scripts or styles from anywhere else, so it can't break and makes no third-party requests. Linked from Settings. Served by the harness (copied verbatim) and asserted off its own DOM since 2026-09-24 — `tests/smoke.mjs` §19. **Its self-containment is gated since 2026-11-19** — the gate's `[2]` CSP check walks the page's content rather than two attribute spellings of one scheme: every attribute the browser fetches, every `url()`/`@import` in its CSS, and no `<script>`/`<iframe>`/`<object>`/`<embed>` tag at all, inline included. The old clause passed a `@font-face` webfont, an `@import`, a single-quoted remote `<script>` and a protocol-relative tracking pixel, all four measured |
| `.github/workflows/deploy.yml` | the deploy workflow: 5-file publish to GitHub Pages. (`ci.yml` is the PR gate — see Deployment) |
| `docs/project-notes.md` | the mechanisms, history and figures moved out of this file on 2026-09-27 — Architecture detail, analytics event list, ops dashboard, nightly-loop history, Supabase, Testing, Open items |
| `.claude/settings.json` + `scripts/hooks/pre_push_gate.mjs` | the harness hooks — see Harness hooks |
| `BACKLOG.md` | the nightly loop's durable memory: queue, parked items, blocked, Done log |
| `docs/nightly/` + `scripts/nightly_check.mjs` | the nightly loop since 2026-12-09: `playbook.md` (its instructions; a hash-pinned Fixed contract plus the *Rules learned* it edits), `ideas.md` (the scored enhancement pool, max 12), `scorecard.md` (one row per night: predicted vs blind-eval score, the heartbeat). The checker pins the contract and caps all three |
| `docs/leadership.md` + `docs/cos/` | the operating committee: charter and approval tiers; `now.md` (the one page Pat reads), `brief.md` (weekly), `inbox.md` (ideas and off-plan work), `seats/` (one queue per seat, max 5). Caps held by `scripts/cos_check.mjs`, and **read rather than grepped since 2026-12-03** — the counting was two marker-family regexes, so a seat queue normalized from `1. ` to `- ` scored **zero** and could hold any number of items, and `## Needs Pat` renumbered the other way did the same; the two halves of `docs/cos/` disagree about markers today, so normalizing either one silently deleted a cap. The thread cap sectioned `now.md` first, so a fourth **real** thread parked under `## Parked` was invisible to it while the SessionStart hook, which scans the whole file, printed *"The 4 live threads"* into every session — and the hook kept a **second copy** of the thread pattern requiring an em-dash, so T3 written with a plain hyphen dropped `personas` out of every session's context with the cap still green. One definition now (`threadsIn()`, exported here and imported by the hook), so the two readers cannot drift; items counted structurally in both marker families, top level only, fences stripped; two new clauses (a thread outside `## Threads`, a non-thread `### ` heading inside it) and an anti-vacuity floor, because every cap is an **upper** bound and a counter resolving nothing passes all of them. Six measured cases, **wrong in both directions** — a `### How to read this` note turned the gate RED claiming `4 threads (cap 3)` about a file with three, and a fenced numbered list in a seat queue fired the cap. The gate prints what it resolved, not the caps read back. Sixteen breaks and ten GREENS in `tests/smoke.mjs` §63; three rows in `scripts/test_check_build.mjs` prove the **gate** consults them |
| `supabase/migrations/` | `000_core.sql` (`user_data`/`feedback`/`events` + RLS, captured 2026-09-13), `001_swap_board.sql`, `002_ical_subscription.sql` (the iCal feed table), `003_feedback_kind.sql` (the feedback tile tag), `004_ops_console.sql` (the `ops_admins` allow-list + the admin-gated ops RPCs + the first indexes on `events`/`feedback`; applied 2026-09-13, gate probed 10/10), `005_feedback_anon_id.sql` (the device join key on `feedback`; applied 2026-09-14), `006_ops_device_trail.sql` (phase 3b — `ops_device_list()` + `ops_device()`, the per-device touch-point trail; applied 2026-09-16, gate probed 6/6 including over the real REST API with the public anon key), `007_feedback_inbox_anon_id.sql` (adds `anon_id` to `ops_feedback_inbox()` so a report links to that device's trail; applied 2026-09-16 — a DROP and recreate, because Postgres cannot add an OUT column with CREATE OR REPLACE, with the grants and the `anon` denial re-probed after). 000→004 in order stands up a fresh project; 000 is a snapshot of the schema *before* `kind`, so it is never back-edited |
| `supabase/functions/ical-proxy/index.ts` | SSRF-guarded Edge Function that fetches a nurse's secret iCal feed (deployed, `verify_jwt` on) |
| `scripts/groom_seed.mjs` + `scripts/test_groom_seed.mjs` | Reddit-seed groom tooling + its 33-assertion suite |
| `scripts/check_build.mjs` | the mechanical invariant gate — parses the JSX and asserts Invariants 1, 2, 4, 5, 6, 8, 9, plus that the extracted core below is in sync, (since 2026-10-10) that no wage-core definition names a persona, (since 2026-10-12) the operating committee's caps, and (since 2026-10-26, a third since 2026-10-29) three of Invariant 13's five clauses — no feed field in `serializeState`, no logging in `ical-proxy`, no title kept by the .ics parser — (since 2026-10-30) that **every host the published HTML loads is permitted by its own CSP**, the forward direction only — plus, since 2026-11-19, that **`privacy.html` really is self-contained**, which that same check had been asserting with a regex over two attribute spellings of one scheme while printing the word for the whole property (a webfont through CSS `url()`, an `@import`, a single-quoted remote `<script>` and a protocol-relative tracking pixel all passed it, measured) — and (since 2026-10-31) that **the same-origin `pdf.worker.min.js` is the build the CDN pin names**, which is the sixth script the app loads and the one none of the other mechanisms can see, and (since 2026-11-01) that **the test harness installs and rewrites exactly the pins `index.html` ships** — `tests/harness.mjs` holds the five CDN versions a second time, in `PKGS` and `MAP`, and a disagreement makes the 910-assertion suite pass against a different build than production runs, and (since 2026-11-22) that **every write to `user_data` carries a conflict target** —
Invariant 4's check was one unanchored regex printing the word `present`, and six realistic
23505-forever edits left the gate green while two behaviour-neutral formatting edits turned it
red, because it pinned the payload's property order and the options object's spacing; the set of
write sites is derived now, which brings the keepalive unload POST the invariant's own text names
into the gate for the first time — and (since 2026-11-21) that **`ops.html` hands no string to the HTML parser**, which that check had been asserting with a regex over one spelling of one sink — `.innerHTML +=`, `outerHTML`, `insertAdjacentHTML`, a computed `['innerHTML']`, `document.write` and `Object.assign({innerHTML})` all passed it, measured, on the one published page that renders text typed by the public into an admin's same-origin session — and (since 2026-10-27) **its own roster** — the last check declares the others by label and fails if the count moves, because "All N passed" was a number nothing compared, and (since 2026-11-14) that **the storage-key set is DERIVED from the file, not declared beside it** — Invariant 5's check was a hardcoded list of six whose figure read `6/6 intact` while the app used eight keys, so it answered "are these still here?" and could never answer "are these all of them?", and (since 2026-11-10) that **the ops dashboard's event inventory can still see every name that reaches `events`** — it resolves every `track()` shape, every row written to the table is built by `eventRow` (the four callees the inventory walks), and the eight names only an AST can resolve are still in the list, which is the "simplify this back to a grep" guard moved out of a suite CI does not run, and (since 2026-11-11) that **every same-origin link in a published page points at a file the deploy actually copies** — the publish-set check asserts the set is exactly five files and never that those five are *enough*, so a Settings link to a page deploy.yml never copies is green in the gate, drivable in the harness and a 404 in production (PR #209 is the live instance) — and (since 2026-11-25) that **the three boot-hardening mechanisms are READ rather than grepped** — Invariant 1's check was five substrings over the whole file printing four property-words, and it was wrong in BOTH directions: seven realistic edits left the gate green (among them `withTimeout` neutered to the identity function, which removes the WebKit race from every call site in one line, and a `return;` at the top of the watchdog callback, which restores the infinite iPhone spinner verbatim) while three behaviour-neutral ones — hoisting either timeout to a named constant, writing the guard with optional chaining — turned it red; the invariant with `Detect: none` and a blast radius of every WebKit device was held by tests a *comment* could satisfy — and (since 2026-11-24) that **the deploy workflow's triggers are READ rather than grepped** — Invariant 9's check was one unanchored `includes()` of the branch name over the whole file, printing the word `present`, and five realistic edits that stop every deploy left the gate green: the branch line commented out, `branches:` turned into `branches-ignore:` (the name present and now explicitly excluded — the one that fails *open*), `push:` turned into `pull_request:`, a `paths:` filter added, and the `on:` block gutted to `workflow_dispatch:` with the name surviving in a job-level `if:`; it also now holds `cancel-in-progress: true` on the `pages` concurrency group, the structural fix for the 72-hour nine-commit October stall that CLAUDE.md calls a standing property of this deploy path and that **nothing in this repo had ever read** — and (since 2026-11-26) that **the four unload-telemetry mechanisms are READ rather than grepped** — that check was four unanchored regexes over the whole file and its label printed four property-words (`session_end + keepalive + unload error flush + ob_step 0`), and it too was wrong in BOTH directions: **seven of eight** realistic breaks left the gate green — `endSession` never *called* from the unload flush, `return;` at its top, **either** of the two keepalive senders losing the flag alone (they shared one regex, and the `user_data` half is the 2026-10-03 `AbortError` restored on her data rather than on telemetry), `flushClientErrors` ignoring `viaBeacon` with the pinned call site intact, the `ob_step` guard comparing `n > 0`, and the `pagehide` listeners never registered at all — while **all three** behaviour-neutral edits turned it red, the sharpest being annotating the positional boolean as `flushClientErrors(uid, /* viaBeacon */ true)`, which produced a gate failure reading *"the error buffer no longer flushes on unload"* about a line that still flushes it. Six clauses now, derived: the flush is identified by its `pagehide` **registration**, `endSession` must be reachable from it, every raw `fetch` it reaches must carry `keepalive` (**derived from reachability**, so a third unload sender is covered the day it lands), `viaBeacon` must gate `beaconInsert`, `'session_end'` must be the name `eventRow` is handed with no unconditional `return` before the send, and the `ob_step` ref's seed is resolved *through a constant binding* and required to be negative. This is the only channel that says anything about a visit that **ends**, and the 11-25 groom had just read a `session_end {n:3}` from a device with no other row in `events` — and (since 2026-11-23) that **it parses each source ONCE and shares the tree across every walk**, which is a speed change that turned out to be a correctness one. Ten of its checks are AST walks and each called `Babel.transform(body, {presets:['react'], plugins:[{visitor}]})` for its own tree: a full parse AND a full JSX transform of the same 512KB inline script, ~550ms apiece, **15 times**, which is 5.5 of the gate's 6.0 seconds. Under that preset a visitor registered as a plugin sees a call inside a JSX attribute **twice** — once in the JSX tree, once again after the transform re-inserts the same expression as an argument to `React.createElement` — and Invariant 5's check tallied visitor invocations, so it printed **`45 sites`** for the eight nights after its derivation shipped while `index.html` holds exactly **35** (`grep -cE '(localStorage|sessionStorage)\.(getItem|setItem|removeItem)\(' index.html` → 35). Nothing could see it: a figure is not a verdict, the gate passed either way, and no row in the meta-test read it. Sites are keyed on their node's own offset now, so the count is right however many passes a future walk makes — the fix is the dedupe, **not** the parser choice, because "parse without the preset" is one preset away from wrong again. The walks also no longer read 69% synthesized nodes (3,482 CallExpressions in the source against 11,090 after the react preset), which matters because several of these checks use a node count as an anti-vacuity floor. Gate 6.03s → **2.65s**; the meta-test ~8min → **4m7s**. The summary now prints the pair (`4 AST parse(s) shared by 25 walk(s)` tonight) so the cache is asserted rather than claimed — and `test_check_build.mjs` pins the EXACT pair, which is how the 2026-11-25 and 11-26 neuterings were each caught losing a walk nothing else noticed — and (since 2026-11-27) that **the harness really cannot write to production**, which is the one property in this repo whose violation has already SHIPPED: from 2026-09-07 to 09-16 every CI run inserted real rows into production `events` (291 of them, 251 carrying Playwright's impossible `iPhone OS 15_0` + `Version/18.0` pair), and CLAUDE.md still records every activation figure since as inflated by that cohort. That check was two unanchored regexes over `tests/harness.mjs` plus two literal call-site matches, and its label printed the property-word `scratch copies point at `.invalid``. Measured before anything was written, **seven realistic edits left the gate printing `All 21 mechanical checks passed`**: `neutralizeSupabase` neutered to `return html;` on its first line (one line, the debugging shape, and it restores the 2026-09-07 defect verbatim — every regex still matched because the dead swap was still in the file); the host swap dropped from the returned expression; **the neutral host repointed at `https://mnnlgcxnvodjwlhhiphq.supabase.co`**, green because `/\.invalid'/` was matching a *different line* — the `EXPECTED_NETWORK` list 100 lines further down, which a whole-file regex cannot distinguish; the scratch page **written before** it is neutralised, with the pinned call site surviving character for character and the production bytes on disk; `buildOpsScratch`'s call left behind **as a comment** (Invariant 1's break (c) one file over); and either self-guard removed, which turns the rewrite into a no-op that reports success. It was wrong in the other direction too: renaming the constant, and renaming the local `html` to `doc` inside `buildOpsScratch`, both turned it **red** with no behaviour changed. Five properties plus three anti-vacuity floors, read from the module's AST — the neutraliser is identified by **what it does** (a string replacement whose source resolves to a `*.supabase.co` URL and whose replacement resolves to a host under `.invalid`, RFC 2606), never by its name; that replacement must be **reachable**; both self-guards must still throw; and the pages are **derived from the writes** — every `writeFileSync` of an `.html` file must be handed a value the neutraliser produced earlier in the same function, so a third scratch page is covered the day it lands and the page variable is resolved by binding rather than by the name `html`. `tests/harness.mjs` is an ES module, so this is the gate's first `sourceType:'module'` parse: parses 3 → 4, walks 24 → 25. Anything unresolvable **throws** — a module that does not parse, or a write it cannot resolve, is classified rather than waved through. Eight `must()`s, **ten deliberate breaks** and three GREENS. No live defect — both pages are neutralised today. — and (since 2026-11-28) that **the publish set is DERIVED from the deploy workflow, and that the directory it stages is what actually SHIPS**, which is the half nothing had ever read: that check was `/cp CNAME _site\//` plus two more of the same shape plus one anchored `matchAll`, and it never looked at the step that uploads. Measured before anything was written, **seven of eleven realistic edits left the gate printing `All 21 mechanical checks passed`** — the sharpest being **`path: '_site'` on the upload step changed to `path: '.'`**, which publishes the WHOLE REPOSITORY to badgebudget.com (`BACKLOG.md`, `CLAUDE.md`, `docs/cos/`, `supabase/migrations/`, `scripts/ops_gate_probe.sql`) with the five `cp` lines untouched, and which **nothing else in this repo can see**: no suite drives `deploy.yml`, and `deploy_watch.mjs` hashes the five known files, so it reads `LIVE` while the whole repo is served beside them. The others: the same path pointed at `docs`, an extra file published by `echo > _site/robots.txt`, an extra directory by `cp -r docs _site/` (the regex needed exactly one token between, so it never saw the line at all), an extra file at `_site/legal/`, a deleted `path:` key (which defaults to the repo root) and the upload step removed outright. It was wrong in the other direction too, and both of those were live defects: **`cp -v index.html _site/`** and **consolidating the five near-identical lines to `cp index.html CNAME _site/`** each turned the gate red, the second printing *"CNAME dropped from the publish set — the site falls off badgebudget.com"* about a line that copies CNAME — and each broke the SIBLING published-link check at the same time, because that one held a second copy of the same regex. One derivation serves both now: the staging script is read, **every command in it is classified** (a `cp` publishes, `mkdir _site` does not, anything else throws), each copy must land at the top level of `_site` under its own name, and the uploaded `path:` must be that same directory. `jobs:` is parsed for this, which Invariant 9's check deliberately refuses to do — so it is its own reader over the shared tokeniser, scoped to `steps:` and within a step to `name`/`uses`/`run`/`with`. No live defect: the workflow is correct today. **Eleven deliberate breaks and six GREENS**, falsifiable both ways and both measured — and (since 2026-11-29) that **the ops console's OTHER three clauses are read rather than grepped**, the three that had `noindex`, `no service_role` and `unlinked` as whole-file substrings with **not one deliberate break between them** in the 77 days since `ops.html` joined the publish set: measured before anything was written, three realistic edits left the gate printing `All 21 mechanical checks passed` — **a real-shaped `service_role` JWT in place of the anon key** (the literal lives base64-encoded inside the token's payload and appears nowhere in the file, so `/service_role/` was only ever a test for someone typing the words out, and CLAUDE.md names this clause as the only one here that is *a breach, not a weakened layer*: a shipped service key bypasses RLS, so view-source on a public page reads and writes every row of `user_data`), **the robots meta commented out** (read as live verbatim — Invariant 1's break (c) in a second file), and an **`sb_secret_…` key**, Supabase's current scheme, which is not a JWT at all — while four behaviour-neutral edits turned it red, among them a comment in `index.html` mentioning `ops.html` (writing the rule down in the file it is about, with a message accusing the app of linking) and a comment in `ops.html` warning *never paste a `service_role` key here*, which failed the clause it was warning about. Now: `noindex` resolved from a real `<meta>` tag with HTML comments stripped first, any quoting and any order, `content` split into directives and a contradictory `index`/`all` rejected; every credential-shaped token **classified** (a JWT's payload decoded and its `role` required to be `anon`, `sb_publishable_` passed, `sb_secret_` failed, an undecodable payload **thrown** — a key it cannot classify is not a key it has cleared); and `unlinked` keeping both halves, the app's tags walked for an attribute resolving to the console **and** its two inline scripts for a string literal naming it, so `window.open('ops.html')` is still caught while prose about the rule is free. Walks 25 → 27, parses unchanged at 4. Thirteen breaks, four GREENS — and (since 2026-11-30) that **both halves of the `@scrubpay` .ics sentinel are READ rather than grepped**, which was the last substring-shaped check left in this gate: a count of `/'UID:scrubpay-'\s*\+/g` plus `includes("indexOf('@scrubpay')")`, printing `2 export stamps + import drops`. Measured before anything was written, **three realistic edits left the gate printing `All 21 mechanical checks passed`** — the export's **`@scrubpay` suffix** changed to `@badgebudget` on both sites (the counted prefix untouched, while the import matches on the suffix, so every event this app has ever exported re-imports as a duplicate, and a brand find/replace is precisely what the 2026-09-04 rename kept these strings from), the drop condition **inverted** (`>=0` → `<0`, one character, grepped substring intact — it then drops every *foreign* event and imports our own), and the drop **losing its `return`** (counted as dropped, parsed anyway) — while **three behaviour-identical edits turned it red**: `.includes()` for `indexOf(…)>=0`, the sentinel hoisted to a constant, and the two stamps written as template literals, the last two accusing a correct file of *"import no longer drops its own UIDs"* and *"found 0"*. Now: the export half is a **pairing** (every `BEGIN:VEVENT` the exporter writes must carry a UID whose resolved shape starts `UID:scrubpay-` and ends `@scrubpay`, resolved through concatenation, template literals, constant bindings and a single-return helper — the last because the first draft went **red** on consolidating the two stamps into one `icsUid()`, caught by its own GREEN row before shipping), and the import half is **semantics** (the sentinel resolves to the same spelled-once literal, its subject traces through its binding to a VEVENT's `UID`, the comparison must mean *contains* with `> 0` **rejected as unclassifiable** rather than guessed at, and the branch must return). Walks 27 → **30**, parses unchanged at 4. Fifteen breaks, seven GREENS. **The gate is defence in depth here** — `tests/smoke.mjs` §52 runs in CI and would have caught two of the three measured green-but-broken edits off the real exported bytes. 21 checks |
| `scripts/test_check_build.mjs` | the gate's own meta-test (242 — 236 until the committee caps' two gate-level breaks and two GREENS 2026-12-03, 217 until Invariant 6's derivation added twelve breaks and seven GREENS 2026-11-30, 200 until the ops-console read added thirteen breaks and four GREENS 2026-11-29, 184 until the publish-set derivation added ten breaks and six GREENS 2026-11-28, 172 until the harness-neutraliser read added nine net breaks and three GREENS 2026-11-27, 151 until the unload-telemetry read added eighteen breaks and three GREENS 2026-11-26, 127 until Invariant 1's boot-hardening read added twenty-two breaks and three GREENS 2026-11-25, 104 until Invariant 9's trigger read added fifteen breaks and eight GREENS 2026-11-24, 100 until the shared-AST walk added one break and the ninth GREEN 2026-11-23, 86 until Invariant 4's derivation added eleven breaks and the sixth, seventh and eighth GREENS 2026-11-22, 76 until the ops.html HTML-sink walk added eight breaks and the fourth and fifth GREENS 2026-11-21, 70 until the ops.html SRI clauses added five breaks and a third GREEN 2026-11-20, 62 until privacy.html's self-containment added six breaks and the first two GREENS 2026-11-19, 55 until Invariant 5's derivation clause added seven breaks 2026-11-14, 51 until the published-link check's four breaks 2026-11-11, 46 until the event-inventory check's five breaks 2026-11-10, 41 until the harness-pin check's five breaks 2026-11-01, 33 until the pdf.js-worker check's eight breaks 2026-10-31, 28 until the CSP clause's five 2026-10-30, 23 until the parser clause's five 2026-10-29) — the roster, plus **188 deliberate breaks covering all twenty-one checks** and, since 2026-11-19, **forty-five GREENS — edits that must leave the gate GREEN**, because every other assertion in the file asks only "does a break go red?" and one false positive on an ordinary edit gets a check *weakened* by whoever meets it (the first is negative-tested on a measurement rather than an argument: a walk that counts `<a href>` as a fetch passes today's clean page, so the clean baseline cannot see it), each run against a `.gate-scratch/` copy and required to exit non-zero AND name the right invariant. A check holding several clauses gets one break per clause, because a group of `must()`s broken as a group only proves that *one* of them has teeth. **Since 2026-10-30 a break may pin the failing check's LABEL as well as its tag**, and the nineteen `[2]` breaks do: **three** checks share that tag now (SRI, the CSP, and the pdf.js worker), so `✗ [2]` alone would credit a CSP break to the SRI check and count a break that failed the wrong row as a win. **`events` became the second shared tag on 2026-11-10** (unload telemetry, the harness neutraliser, the event inventory) and the two pre-existing `[events]` breaks had carried no pin — the same hole, quietly reappeared in a band nobody had revisited; all seven now pin the label. The pin is negative-tested like any assertion — pointing it at the wrong label turns all five CSP breaks red (measured 2026-10-30) and all eight worker breaks red (measured 2026-10-31, 33 passed / 8 failed). A check with a tag of its own needs no label pin, which is why the five `[harness]` breaks added 2026-11-01 carry none; they were negative-tested the other way instead — neutering the check to `return` turns all five red (measured 2026-11-01, 41 passed / 5 failed). The five `[events]` inventory breaks were negative-tested the first way: pointing their pin at a different real label turns all five red (measured 2026-11-10, 46 passed / 5 failed). **`8` became the THIRD shared tag on 2026-11-11** (the publish set, the ops console, the published-link walk) — and unlike the other two it had been shared by two checks since 2026-09-13 with *neither* break pinned, so the hole predates the rule rather than reappearing after it; all five `[8]` breaks pin the label now, negative-tested the same way (measured 2026-11-11, 51 passed / 4 failed). **The six privacy.html breaks added 2026-11-19 were negative-tested the second way and the two GREENS the opposite way**: neutering the self-containment walk turns all **seven** privacy breaks red while both controls stay green (63 passed / 7 failed), and over-rejecting turns the two controls red (66 / 4) — and the neutered run is also where the label pin earned itself again, reporting the empty-page break as a wrong-row failure because with the walk gone it fails `[8]` instead of `[2]`. **The five ops.html SRI breaks added 2026-11-20 were negative-tested the second way and the new GREEN the opposite way**: neutering the ops half of the check turns all five red while all three controls stay green (71 passed / 5 failed) — and that run is the *third* time the label pin earned itself, reporting the no-remote-script break as a wrong-row failure because with the ops walk gone it fails `[harness]` instead of `[2]` — while swapping the url+hash comparison for a whole-tag string match turns the new control red and leaves all five breaks passing (75 / 1). **The eight ops.html HTML-sink breaks added 2026-11-21 were negative-tested both ways too, and the second direction is the one that earned its place**: neutering the sink half turns all **nine** `[8]`-ops rows red — the eight new ones plus the pre-existing innerHTML break — while all five GREENS stay green (77 passed / 9 failed), and swapping the AST walk for a widened regex that strips `//` comments first turns **exactly** the two new GREENS red while all 76 breaks stay green (84 / 2). That second run is the whole argument for having GREENS: the naive repair is green on the clean baseline, so nothing else in the suite can see it. **The 2026-11-23 rows were negative-tested three ways, and one of them caught a bad assertion of its own**: neuter the AST cache and the parse-count row goes red alone (103 / 1, `15 AST parse(s)` where 3 is the floor); revert the site dedupe to a tally and **only** the ninth GREEN goes red, reporting `45 sites` while the clean baseline still reads 35 (103 / 1) — the clean page cannot see this one, which is the whole reason it is a row; and take the tempting repair for the new `[8]` break (parse `ops.html` *with* the jsx plugin) and that break passes a deliberately broken tree (103 / 1). The caught mistake: the GREEN's first draft reverted `walk()` to a transform and then traversed the resulting AST **separately**, which does not reproduce the double-visit at all — it passed with the fix reverted. The double-visit needs the visitor registered **as a Babel plugin**, so the row replaces the whole helper. An assertion that only ever passes is what this file exists to refuse, and it nearly shipped one. **The 2026-11-24 rows were negative-tested in both directions and both measured**: neuter the `[9]` check to a bare `return` and **all sixteen of its breaks stop failing** (0 still red) while **all eight of its GREENS stay green** (8/8) — so every break was failing because of that check rather than incidentally, which is the direction that matters for a check whose predecessor was a bare `includes()` and therefore green on every edit. The eighth GREEN was added in review of the rewrite itself: `on` is a YAML 1.1 boolean, yamllint's `truthy` rule suggests writing it `"on":`, and the first version compared the whole line after stripping only its outer quotes — so `"on":` became `on":`, matched nothing, and would have failed a workflow that deploys perfectly well. A seventh GREEN is earned by a measurement rather than an argument: the first draft parsed the whole workflow from the root and went **red on the real, unedited file**, because `jobs:` holds sequences-of-mappings and `run: |` block scalars the check makes no claim about. **The 2026-11-25 rows were negative-tested in both directions and both measured**: neuter the `[1]` check to a bare return and **all twenty-two of its breaks stop failing** (0 still red) while **all twenty-one GREENS stay green** (21/21) — and that run also put the 11-23 parse-count row to work for the second time, reporting `3 AST parse(s) shared by 15 walk(s)` because the neutered check took eight walks with it, which is a figure no break and no GREEN would have noticed. **One of the new rows caught a bad assertion of its own before it shipped**, which is the second time that has happened in three nights: the check's first draft asserted `bootErrReads >= 1` over the whole boot script, and the break for it — deleting the watchdog screen's own read of `window.__bootError` — **passed a deliberately broken tree**, because two of the three reads are the `if(!window.__bootError)` guards in the two listeners and they exist only to keep the FIRST error. The assertion was vacuous in exactly the direction that matters and the clean baseline could never have said so; it is scoped to the watchdog callback now. **The 2026-11-26 rows were negative-tested in both directions and both measured**: neuter the unload-telemetry check and **all nineteen of its breaks stop failing** — the eighteen new ones plus the pre-existing whole-file `keepalive: false` row — while **all twenty-one GREENS stay green** (152 passed / 20 failed), and the 20th failure is the 11-23 parse-count row going red **on its own** because the neutered check took its walk with it, which is the *third* time that row has caught something no break and no GREEN would have noticed. The other direction is the one that earns the GREENS: restore the four old regexes and the clean page is still **green**, 15 of the 18 new breaks pass a deliberately broken tree, and **exactly** the three new GREENS go red (155 / 17) — two of them naming the old clause's own false accusation. That run also put the label pin to work twice more, reporting the `window.fetch` and renamed-`session_end` breaks as wrong-row failures because without this check they fail `[4]` and the inventory row instead. Why both halves: a gate whose `must()` is neutered to a no-op still prints "All 19 mechanical checks passed", and the roster half passes it completely — only the breaks catch it (measured 2026-10-27: 16 of 23 fail). **The 2026-11-28 rows were negative-tested in both directions and both measured**: neuter the derivation and **all eleven publish-set breaks stop failing** while **all six of its GREENS stay green** (0 still red, 6/6) — and restoring the old regex clause is the run that earns those GREENS, because it leaves the clean workflow **green**, lets seven of the eleven breaks pass a deliberately broken file, and turns **exactly** the two measured false-positive rows red (4 still red, 4/6 green). **The 2026-11-29 rows were negative-tested in both directions and both measured**: neuter the ops console's three new clauses and **all thirteen of their breaks stop failing while all four of their GREENS stay green** (0 still red, 4/4) — and that run is the **fourth** time the 11-23 parse-count row has caught something no break and no GREEN would notice, printing `4 AST parse(s) shared by 25 walk(s)` because the neutered clause took its two walks with it, and the **fifth and sixth** times the label pin earned itself, because with the clause gone both of its anti-vacuity floor breaks fail `[2]` instead of `[8]`. The other direction is the one that earns those GREENS: restore the three substrings and the clean page is **still green**, seven of the thirteen breaks pass a deliberately broken page, and **all four** GREENS go red (6 still red, 0/4 green), each naming the old clause's own false accusation. **The 2026-11-30 rows were negative-tested in both directions and both measured**: neuter the `[6]` derivation and **all fifteen of its breaks stop failing while all seven of its GREENS stay green** (0 still red, 7/7) — the **fifth** time the 11-23 parse-count row has caught what nothing else would, printing `4 AST parse(s) shared by 27 walk(s)` because the neutered check takes its three walks with it. Restore the two regexes and the clean page is **still green**, **ten of the fifteen** breaks pass a deliberately broken tree, and **five of the seven** GREENS go red (5 still red, 2/7 green) — three of those five are measured false positives of the old clause and two are false positives of the obvious *new* implementation, which is a weaker claim and is stated as one in the file. **The 2026-12-03 rows are three breaks and two GREENS on the committee caps, and they are the WIRING half of a split**: the sixteen rows on the caps themselves live in `tests/smoke.mjs` §63, which CI runs, while these three prove the **gate** consults them — two on cases the old regexes could not see (a seat queue normalized to bullets and grown past the cap, a fourth thread parked outside `## Threads`) and the pre-existing fourth-thread row kept so the rewrite cannot trade it away. Both GREENS carry a FIGURE predicate rather than only a green exit, because the same commit changed the `[cos]` label from the caps read back to what was resolved, and a check that passes while printing a count nothing reads is the defect being fixed. **Not in CI yet** — the `gate` job needs one line, and editing a workflow file is blocked for agent sessions |
| `scripts/extract_core.mjs` + `supabase/functions/_shared/badgebudget-core.mjs` + `tests/core.test.mjs` | the pure domain core (wage math, pay-period paycheck, sanitizer, patterns, stub parser) sliced out of `index.html`'s `/* @core:begin … */` regions into an importable ES module — **generated, committed, never hand-edited** — and its Node unit tests (**223** — 207 until the shift-colour migration band 2026-12-31b, which is the half of §109's glyph-legibility dose that WRITES to her data: `color` is user-editable and persisted, so moving four values in `DIFF_DEFAULTS` reaches new users only, and `migrateDiffColor` is what carries an existing device. It held ONE superseded hex per key — the pre-2026-10-03 default — so the pass would have reached a device still on that ancient colour and left every device carrying the 10-03 default, which is every real one, on the old ink forever; it is a LIST per key now and each pass APPENDS rather than replaces. Sixteen rows and four measured breaks, and the two that matter are CONTROLS pulling against the headline: a colour she PICKED is never touched (break 3 forces every stored value to the default and reds it alone), and `amount`/`type`/`active` and any unknown field survive (break 4 resets `amount` beside the colour and reds it alone) — hard line 4. A seventeenth row is the invariant the lists must keep: **no key may list its own live default**, because a list that grows to contain it stops being a record of what was replaced and quietly weakens the hand-picked control for any nurse who chose today's value on purpose. 175 until the mutation band 2026-12-02, 135 until dated pay items 2026-10-20, 116 until effective-dated rates 2026-10-17, 111 until the manual-sync preference 2026-10-16, 83 until the pay events 2026-10-11, 71 until the FICA health-premium split 2026-10-11, 51 until the configurable work period, 20 until onboarding v2's presets and whitelist, both 2026-10-10). One copy of the math, two callers: the app and the MCP gateway (2026-10-07).
**Since 2026-12-02 the suite also asks whether its own assertions CAN fail**: a mutation band at
its foot patches one line of the generated core into a scratch copy and re-runs this same file
against it (`CORE_MODULE=<copy>`, `CORE_MUTATIONS=0` on the child to stop the recursion),
**24 mutations**, each required to make the child exit non-zero *and* print a named FAIL. It is
the first repeatable answer to that question for Invariant 3, which carries `Detect: none` and a
blast radius of every displayed dollar figure: the math had been mutation-tested exactly once,
**by hand**, in the 2026-10-11 wage-core session (23 mutations, in the Done log), and nothing had
re-run it since. It lives inside this suite rather than in a script of its own because **CI runs
this suite** and editing a workflow file is blocked for agent sessions — the same reason
`access_watch`'s classifier sits in smoke §59 instead of being a fourth orphan suite. Two
properties keep it from being decorative, both measured: an anchor that no longer matches the
core **exactly once** is a FAILURE and never a skip (a silently-unapplied mutation is how a list
like this rots), and two **CONTROL** rows run through the same `runCore()` and assert the opposite
outcome — an unmutated copy must come back green with its full count, and a comment-only edit
must too — so a runner stuck on *caught* turns exactly the two controls red (measured: 205/2) and
one stuck on *green* turns all 24 mutation rows red (182/25). **It found one live coverage hole
and one trap.** The hole: `roundCents`'s negative branch was unreached, so replacing the whole
helper with a plain `Math.round(x)` left all 175 assertions green while `Math.floor` and
`Math.ceil` were each caught by several — `Math.round(-0.5)` is `-0`, which is the "silently
favour one direction on negative adjustments" the helper's own comment names. Closed with four
assertions on the exported helper, and the pairing is self-proving: revert them and **exactly**
the `roundCents-plain-round` row goes red (measured, child back to 175). The trap is recorded in
`BACKLOG.md` and deliberately **not** fixed, because the fix is inside wage core:
`workPeriodRule`'s 8/80 record returns `days:14, hours:80, daily:8` and **the engine reads none
of the three** — `overtimePremiumCents` re-states the 80 as a literal in its own `is880` branch,
the daily 8 as a literal `dayHours > 8`, `workPeriodChunks` has a separate `8-80` branch that
never looks at `rule.days`, and the Breakdown's label is the hard-coded string `'8 in a day or
80 in the period'`. All four fields can be set to anything and the suite stays green **because
they are dead data, not because the suite is blind**, so the mutations are on the literals the
engine really reads (all four caught) and anyone who "fixes" the 8/80 threshold in the obvious
place changes nothing. Five deliberate breaks, measured in both directions |
| `tests/harness.mjs` + `tests/smoke.mjs` | the Playwright rig, in git since 2026-09-07; **2203 assertions** on an iPhone 13 profile, plus first-gen iPhone SE in §30, §38, §77, §78, §79,
§80, §81, §82, §84, §85, §86, §87, §88, §89, §90, §91, §92, §93, §94, §95, §96, §97, §98, §99, §100, §101, §102, §103, §104, §105, §106, §107, §108, §109, §110, §111 and §112 (the line read "2,090" and then "2,106" against a real total of **2,080**, so two consecutive nights
wrote a figure nobody regenerated; this one is read off the run — 2,203 passed / 0 failed, 111/111 sections — which is what
the parenthesis at the end of this list asks for. Read "2,178" until §112 GAVE EVERY KIND OF SHIFT ITS OWN MARK, AND MADE THE DAY NAME IT
2027-01-02 — §111 derived the calendar key from her own differentials and its blind eval then
measured the half a key cannot fix: `addDiff` assigns every custom the same `CUSTOM_DIFF_COLOR` and
`SHIFT_GLYPH` has no key for them, so two custom types are **one mark in one ink**. Re-driven off
the same instrument the fix would be judged by before anything was written (the 12-28/12-29 rule),
at both widths, keyed on each cell's own DATE rather than on the glyph CHARACTER (§109's own rule),
and **the pool's headline was wrong about which collision mattered**. The grid draws **NINE** types
with **FOUR** characters, and the defect is not the sun/moon pairs at all — it is the `●` family, a
**THREE-WAY** collision: `weekday-eve` rgb(110,102,90) plus two customs that are `● rgb(95,108,69)`
**twice**, ΔE **0.0**. Those are different classes, and the figures are the whole argument: ☀
base/weekend-day sit **ΔE 39.5** apart and ☾ night/weekend-eve **41.6**, where two customs were the
same character in the **same ink**, in the cell and — since §111 — in two key rows as well.
**AND THE CELL'S OWN LABEL NAMED NO TYPE AT ALL, for any of the nine**, at both widths:
`"Sat Jan 02 2027, 1 shift, about $579 take-home, today"`. So the glyph was the only channel
carrying *what kind* and a screen reader had **no answer at any depth from the grid** — stricter than
§109's note that it "does reach the cell's own label", which §111 had already measured as true of
the count and the money and false of the type. That half is row D, and it is what closes the ΔE 0.0
case **outright** for that channel, because her two names differ where her two inks do not.
**DERIVED, never stored** (hard line 4): the mark comes from the type's position among the fallback
family and the name from `d.name` — the SAME binding §111's key and the SHIFT TYPE chips read, so
three readers cannot disagree. No new field on her data, no migration, no sanitizer branch.
**SILHOUETTES, not filled-vs-outline** — circle / triangle / square / diamond — because ☀-vs-☼ is
the ~1.6mm discrimination §109's own eval called near-imperceptible and scored **5** for, and this
band deliberately does not spend the night there. `weekday-eve` sorts first in `DIFF_DEFAULTS`, so
it **KEEPS today's ●** and a nurse with no custom differentials sees nothing change at all (row C).
**Row J is the guard on the over-reach and only a figure could have written it**: ☀ and ☾ carry
day-vs-night ACROSS the weekday/weekend pairs on purpose, so they must still SHARE a character and
stay above §109 row J's ΔE floor of 20. Break 3 gives all nine a unique character (☀→☼, ☾→☽) and its
measurement is the argument: **ΔE is UNCHANGED at 39.5 / 41.6 and only the sharing flips**, so
nothing that grades colour could have seen it — and it reds §111 row A2 at the same time.
**COST: ZERO, measured against the build before in a worktree rather than claimed.** At both widths
the key's height (69 / 123), `docH` (1956 / 2044), the calendar's own `scrollHeight` (6735 / 5895),
its 488 cells, its 479 `.plus` marks and all nine amounts are **byte-identical**. Display only
(Invariant 3): a character and a name she already stored, no expression moved, the extracted core
**byte-identical**. The realistic creep is the one the CHIPS carry — `diffRateLabel`'s `+$10.00/hr`
(§70) — so row G refuses a `$` or a digit in any name the label prints on the default-named state,
and break 8 is that creep.
**WHAT IT COSTS IN ONE NARROW STATE IS STATED RATHER THAN HIDDEN, and it is PRE-EXISTING in kind.**
A day holding FOUR fallback-family shifts already clipped its marks on the build before: `.dots` is
`scrollWidth 44` against `clientWidth` **32** at 390 and **22** at 320, so the 3rd and 4th marks were
already painted outside the box. ▲ and ◆ are ~1.3px wider than ●, so that becomes 46 against the
same 32 / 22 — the **BOX does not move** (row I pins `.dots` and the cell byte-identical and every
mark at the cell's own 9.5px, and break 7's "make them easier to see" reds it alone) and the clip
gets 2px deeper where it was already 12 and 22px deep. Row I is deliberately the **PAIRING** rather
than a complaint: in exactly that state the label now names **all four** types where the grid can
paint about two and a half of them.
**Twenty-five assertions across two widths and five states, NINE measured breaks**, every row
covered, three of them CONTROLS (C, E, J) and one a FLOOR (H), and **four of the nine red exactly
one row** (4 → C, 6 → H, 7 → I, 9 → D2). **Break 6 is the vacuity door**: the marks drawn, distinct,
correctly named and the cell **INERT** (§82 break 2's shape, one `pointer-events:none`) reds **H
alone** at `own 0/9` while A, A2, B, C, D, D2, E, F, G, I and J all stay green, each truthfully
reporting a perfectly distinct, perfectly named mark on a cell nobody can open. **Break 1 — the
whole revert — reds §111 row G as well**, which is the re-aimed row earning its place the same
night: that row had pinned the two fallback marks as sharing ONE character, which was the defect, so
it now requires a mark on each and requires them to DIFFER, strictly stronger than the equality it
replaces (§111 row K's comment is corrected rather than left to go stale — the 12-16 rule).
**ROW H FAILED A CORRECT BUILD FIRST, and it was a finding about this band's own read**: the nine
marked days span 25 days of a calendar inside a **scroll container** and the shared read scrolls the
KEY into view, so `document.elementFromPoint` — which answers only for coordinates inside the
WINDOW — was asked about four cells that were off screen, and H reported `own 5/9` at both widths
about a grid that is perfect. That is §107 row D's lesson (`.dow` read `0/112 drawn` for the same
reason) and §111 row I's, arriving for the **FOURTH** time in five weeks. The hit test is its own
pass now, bringing each cell into view before asking about it, which is the faithful state.
**And one clause was named in the ledger before it was written**: break 9 (`shiftTypeNames` not
deduped) had no row that could red it, because every seeded day held one shift — row D2 drives a day
with TWO shifts of one type and requires `2 shifts, Night` rather than `, Night, Night,` (the 12-13b
rule). What this does NOT fix is stated rather than left for the eval: past four custom
differentials the fallback set **WRAPS**, so a fifth draws `●` again beside `weekday-eve` — both
still named in the key and in the cell's own label, so it is ambiguity about which mark and never
about which types exist, and it is filed with that reasoning.
**CI FALSIFIED ROW I ON A BUILD THIS CONTAINER CALLED 2203/0, which is the one direction a local run
cannot see and the FOURTH time it has happened** (§92's screenshot mode, §76 row I's fold, §110's
cell containment, now this). That row pinned the four-mark cell's boxes as absolute literals —
`.dots 32.28x9.5 cw 32` at 390 and `22.28 / cw 22` at 320 — and the runner read **`45x9.5 cw 45` at
BOTH widths**, because a geometric glyph's advance width is a coin flip on which font the renderer
resolves. The 12-14b rule, in one of my own rows. It asserts the RELATIONSHIP now, which is what
this band can actually move: the four-mark cell's box equals a **ONE-MARK cell's box in the same
grid** (a day carrying a BUILT-IN ☾, so a node this band cannot move), their `.dots` rows are the
same height, and every mark renders at the size that cell's own glyph resolves to — with **1px of
tolerance, the instrument's granularity rather than the app's slack**, because two cells sit in
different columns of a 7-column grid and landed on 46.28 against 46.30, and a verdict decided by
0.02px is not a guard (§110's own correction, re-met here). The clip figures are DIAGNOSTICS in the
band's comment now rather than a row.
**AND RE-AIMING IT MADE BREAK 7 FAIL ZERO ROWS, which is a finding about the break rather than the
row** (the 12-10b rule by the zero-rows door): a global `font-size:14px` on `.cell .dots i.glyph`
moves the comparison cell too, so the size clause was self-satisfying — and rightly, because **this
band does not own the glyph's SIZE, it owns which character is drawn**. Break 7 is an inline
`fontSize:14` on the FALLBACK marks only now, which is the shape "make the new shapes easier to see"
would really take inside this band's own render, and it reds **I alone** at `dotsH 14/9.5`.
**The blind eval scored it 7 against a predicted 6 — beating the prediction — with clauses 1 and 2
PASS and clause 3 PARTIAL, and it measured the perceptibility question §109's eval had left open.**
It confirmed the collision off `HEAD~1` (both customs `● rgb(95,108,69)`, **ΔE 0.0**, and tight
crops at DSF 3 reading **58.3% against 58.5% ink coverage** — the same mark twice) and then measured
the fix the same way: **`▲` 42.0% against `■` 68.1%**, a 26-point gap with the square carrying
**1.6×** the triangle's ink and a mean pixel difference **6.9×** the `HEAD~1` figure. Its words:
*"at that size shape difference reads far more strongly than the hue difference §109's family was
working with — I would not call this imperceptible."* It re-verified the zero cost independently
(docH, calendar `scrollHeight`, cell and `.plus` counts and the legend box byte-identical at both
widths) and found boot time indistinguishable over three runs each. **Clause 3 is PARTIAL and the
split is the useful part**: the aria half is new and real (`"Sun Jan 03 2027, 1 shift, Float pool,
about $617 take-home"` against `HEAD~1`'s silence, deduping correctly on a 4-shift day), *tapping*
the day was **already** true on `HEAD~1` (the row reads `7:00 AM · Float pool ×12h` on both), and for
a sighted nurse the grid still prints no words, so the mark is decoded against a key **425px below
the fold at 390 and 542px at 320** — pre-existing and identical on both builds, and the one thing
capping this family.
**Its WISHED is the best finding of the night and is FILED rather than patched at the end of a run**
(`docs/nightly/ideas.md`, 7.5): the SHIFT TYPE chip and the Settings differential row are still a
plain **circle** swatch in `rgb(95,108,69)` — identical for both customs — so the two screens where
she NAMES and PICKS a differential are exactly where the new alphabet is missing, and closing that
is also what would let clause 3 read as true without a trip to the key.
**Of its four new findings, ONE is a deliberate trade and it is recorded as one rather than fixed.**
(b) **Deleting a custom reshuffles every other custom's mark** — three customs `▲ ■ ◆`, delete the
first and the survivors become `▲ ■`, across her whole calendar with nothing saying so; switching
one OFF is stable, so only deletion does it. The marks are positional, which is stable under
ADDITION and not under DELETION. The alternative is identity-bound — hashing the key — and that is
**worse where it counts**: with three marks available, two customs collide about a third of the
time from the moment she creates them, which is the very defect this band exists to fix, and it also
reds row C by moving `weekday-eve` off its ●. A rare cosmetic surprise in which the key and the grid
**move together** (so there is never ambiguity about which types exist) beats a common ambiguity, so
positional stands, with the figures here rather than in a sentence. The other three are bounded and
filed: (a) the set WRAPS at five customs, (c) a custom she coloured herself can share an ink with a
built-in whose shape differs, and (d) `▲ ■ ◆` have been seen only in headless Chromium — they carry
no variation selector, so iOS should give text presentation, but nobody has looked on a real iPhone.
Canaries **5 passed / 6 run**, the one fail the recorded `expected: fail`, no pass→fail flip.
Read "2,151" until §111 MADE THE CALENDAR KEY NAME EVERY MARK THE GRID CAN DRAW
2027-01-01b — §109 made four of the six shift-type glyphs clear AA, scored 5, and its own blind eval named the structural answer it
had not reached: distinct marks per type, and **the missing `Day (regular)` legend row**. Re-driven off the same instrument the fix
would be judged by before anything was written (the 12-28/12-29 rule) and keyed on each cell's own DATE rather than on the glyph
CHARACTER (§109's own rule, which is what both earlier reads of this family got wrong), and the pool item's headline was wrong in
three places. It is **FOUR** characters and not three — ★ and ✦ are their own, and with the `●` fallback the grid can paint
**five**. **THREE** of the types the grid can draw had no row, not one: `weekday-eve`, which Settings can switch on, and every
`custom-*` differential paint an unnamed `●`. And **the key had NO ANSWER for the commonest mark on the grid, while the only row
carrying that mark's character named a different type**: `base` IS Day (regular), the type every plain shift carries, and the key's
only ☀ row was `weekend-day`. **This entry first said "a WRONG answer rather than a missing one" and the build's own blind eval
refuted it the same night, with a measurement worth keeping**: the two suns were never the same colour — base grey
`rgb(107,102,92)` (hue 89.5) against weekend-day rust `rgb(156,74,52)` (hue 41.8), **ΔE76 39.5** — and tapping that day has always
read `Day (regular)` on both builds, so the key was SILENT about her everyday mark rather than wrong about it. Row A2 already held
the true version, which is why it requires the base sun to be NAMED *and* the two ☀ rows to differ in INK; row A is the general
claim. Corrected here, in `index.html` and in §111's own comment rather than left standing.
**The glyph is the ONLY channel carrying type, for a screen reader too, and that CORRECTS a claim §109 made four hours earlier**:
the cell's own aria-label reads `"Sat Jan 02 2027, 1 shift, about $579 take-home"` and **names no type at all** (measured), so
"a screen reader does reach the cell's own label" is true of the count and the money and false of the type. Both §109's entry below
and this band's comment say so now rather than leaving the stale half standing.
**DERIVED from the SHIFT TYPE chips' own expression** (`active` in `AddShiftSheet`: every active differential except `overtime`),
so the key and the chips she taps cannot disagree about what kinds of shift exist and they come out in the same order — one
binding, two readers (§85's rule). Row B asserts that identity **on NAMES rather than on keys**, which is strictly stronger: it
also catches a label drifting from the name she stored, and the old list had that wrong twice over — renaming `night` to
"Nights (7p-7a)" reached the chip and the cell and never the key (the colour was read from her differentials while the label was a
literal, two readers of one row disagreeing inside one node), and `bonus-incentive` read **"Bonus"** against its own stored name
"Bonus incentive", which needs no rename to be wrong. `overtime` is excluded for the chips' own reason: it is a multiplier on a
shift, never a `shiftType`, so it paints no glyph — break 6 reds row F **and** row H, because `Overtime (1.5×)` carries a DIGIT and
that is the same defect arriving at the money clause.
**The union with the types her SAVED shifts use is load-bearing, not tidiness**: `active:false` means *"don't offer me this"* and
never *"stop paying it"* (Architecture), so she can switch Holiday off while holding holiday shifts and the grid keeps painting ★
— a chip-derived set ALONE would drop that row while the mark is still on screen, which is this very defect through a different
door. Break 4 reds row **D alone**. Row E is the CONTROL from the other end, because *"show everything"* satisfies D and is not the
rule: Holiday off with no holiday marks left must LOSE its row, and break 5 reds B and E.
**COST: ZERO at 390, +27px at 320, measured against the build before in a worktree rather than claimed.** Six rows fit the same two
lines at 390 (legend 42px, docH 2037, byte-identical); at 320 the key takes a third line (42 → 69px, docH 1963 → 1990). It sits
~1110px down, so nothing left the first screen, and the grid does not move: the calendar's own `scrollHeight` (6735 / 5895), its
488 cells and its 482 `.plus` marks are byte-identical, which row H holds along with the six seeded amounts as STRINGS. Display
only (Invariant 3): names, colours and glyphs she already stored, no expression moved, the extracted core **byte-identical**. The
realistic creep is the one the CHIPS already carry — `diffRateLabel`'s `+$10.00/hr` under the name (§70) — so row H refuses a `$`
or a digit in any row on the default-named state, and break 8 is that creep.
**Twenty-four assertions across two widths and five states, ELEVEN measured breaks**, every row covered, three of them CONTROLS (E,
F, J) and one a FLOOR (I). **Break 7 is the vacuity door**: the key drawn, derived, correctly named and **INERT** (§82 break 2's
shape, one `pointer-events:none`) reds **I alone** while A, A2, B, C, D, E, F, H and J all stay green, each truthfully reporting a
perfectly derived key nobody can reach. **Break 9 is what earns CONTROL J**: every row given the FALLBACK ink reds A, A2, D and J,
and J is the only row that refuses a key whose own marks cannot be told apart — §109 row J's property asked of the key instead of
of a cell. **Break 10 earns B's ORDER clause** (the key sorted alphabetically, the plausible tidy, reds B and G alone), and
**break 3 is the only break that isolates the LABEL claim** (set derived, labels still literal → A, B, C).
**TWO of the rows failed a CORRECT build first and both were findings about this band's own reads.** (a) Row I reported every row
as not taking its own box **at both widths**: the key sits ~1110px down and `document.elementFromPoint` answers only for
coordinates inside the WINDOW, so it was asked about a point off screen — §107 row D's lesson (`0/112 drawn` on the weekday key,
for the same reason) arriving for the third time in four weeks. The read scrolls the key into view now, which is the faithful state.
(b) Row E's anti-vacuity half asked whether the holiday DATE appeared in the cell read at all, and a day with no shift is still a
calendar cell, so it failed while the key was exactly right; it reads the MARK now, and the floor is that five marks remain.
**The blind eval scored it 7 against a predicted 6 — beating the prediction — and its one NEW finding became row K the same
night.** `addDiff` assigns every custom differential the same `CUSTOM_DIFF_COLOR` and `SHIFT_GLYPH` has no key for them, so **two
custom types are one mark in one ink — `● #5F6C45` twice, ΔE 0.0** — and the key now carries two rows a finger cannot tell apart
where before it carried none. The grid-side collision is **pre-existing and byte-identical on the build before**; the key asserting
it is new. Only a distinct MARK per type fixes it, which is a change to what the CELLS paint and is the remaining half of that pool
item, so row K holds the part that IS true and is why the trade is still worth taking: both are NAMED, with her own two names, and
the names DIFFER — the key is unambiguous about which types exist even where it is ambiguous about which mark is which. **Row J is
deliberately NOT widened to that state**, because its claim was measured over the types carrying a glyph of their own and widening
it would make it demand a fix this band does not ship (the 12-17b rule, from the other side). The eval also read those rows at
**3.14:1**, which came from a blob carrying no `color` at all: `applyData`'s default is the orphan `#9A9082` §109 replaced on
`base` for exactly that reason — so that entry's claim that the hex "appears nowhere in `index.html` but the comments recording
it" is **false**, it survives at thirteen sites, two of them glyph ink. Through the app's own creation path every key row clears AA
(**5.02 to 10.25:1**, measured), which row K pins, scoped to the colour the app itself assigns; the colour-less default writes to
her persisted differential, so it is hard line 4's territory and is FILED with its figure rather than patched at the end of a run.
Its other three findings are pre-existing and filed: the key is **353px below the fold at 390 and 542px at 320**, so at 320 the
grid and the key cannot be on screen together; the legend glyph renders at 10.5px against the cell's 9.5px; and `i.glyph` carries
no `aria-hidden` on either build. Canaries **5 passed / 6 run**, the one fail the recorded `expected: fail`, no pass→fail flip. Read "2,127" until §110 MADE THE PAYCHECK CARD'S THREE FIGURES CONTROLS
2027-01-01 — §105 gave the two hero links a 44px target, §106 a readable ink and §108 an underline, and §108's own blind eval
then named what stops any of that being true of the CARD: the three summary figures ABOVE those links are `background
rgba(255,255,255,.08)` + `border-radius:999px`, which in this app's own visual language IS a button (`.btn-primary`, the
shift-type `.chip-sel` row), and every one of them was an inert `<span>`. Re-driven off the same instrument the fix would be
judged by before anything was written (the 12-28/12-29 rule) and reproduced exactly at BOTH widths: `Gross $864` (93.4x30),
`Taxes & deductions –$191` (176.4x30) and `Keep 78%` (85.6x30), `elementFromPoint` returning `SPAN.chip` at each centre, and a
real `mouse.click` there doing **NOTHING** — 0 of 3, no modal, no sheet, no toast. So the loudest *press me* shapes on the
first screen outranked the 1px underline §108 had just put under the two real controls beneath them.
**THE TIE-BREAK POINTED THE OTHER WAY AND WAS OVERRULED ON A MEASUREMENT, which is stated rather than hidden**: the
glyph/legend item was a day older at the same 7.5, and that family has now had two consecutive doses score at or below
prediction (§107 → 6, §109 → 5) with §109's own eval calling the dimension near-imperceptible at ~1.6mm — the 12-14 rule's
exclusion. This card's family scored 7 and 7.
**The dose is the WHOLE ROW and not the eval's one chip**, because wiring one of three leaves two thirds of the lie standing
and all three figures are itemised by the card they now open (`Gross pay $864`, each deduction, the take-home) — so the rule
she learns in one tap is *any figure on this row opens the card that breaks it down*. That choice is also what makes the
geometry safe, which is the argument rather than a decoration: **every seam it creates is between controls that perform the
IDENTICAL action.** A 44px band on a 30px pill is 7px of bleed against an 8px gap, so stacked chips really do overlap by 6px
and `Keep 78%` reaches 7px into `See the full breakdown ›`'s own band — which begins at **exactly** the chips row's bottom
edge (405 at 320, 341.8 at 390: gap 0px, and that was already true the night before). Unlike §89's `Edit`/`Remove` seam there
is no wrong outcome reachable anywhere in it, and row D is the sweep that says so rather than a sentence claiming it.
**The band is §104's `::after` expander and never padding** (`inset:-7px 0`, no horizontal bleed — every chip is already
85-176px wide): **ZERO layout cost, measured and not claimed** — the pills stay 93.4/176.4/85.6 x **30** px at the identical
x and y, the row stays 68px at 390 and 106px at 320, the hero 226.8/294 and docH 2029/1955, all byte-identical to the build
before, because an absolutely-positioned pseudo-element reflows nothing. The plausible repair is NOT free: `padding:14px 12px`
takes each border box to 44px and grows the row 14px a line (hero 226.8 → 254.8, 294 → 336), which is §87's
padding-is-hit-area lesson arriving on a third surface — break 3, and it reds row C **alone**.
Display only (Invariant 3): not one of the three expressions is changed and each stays inside its own chip, `payChip` computes
nothing and the extracted core is **byte-identical**. Row H is the wage-core-creep direction and is a CROSS-SURFACE identity
rather than a pinned literal — the Gross chip's own figure must appear in the card it opens, so a chip that grows a second
number fails against the breakdown's own arithmetic (break 10 appends ` of $864` and reds H alone).
**Twenty-one assertions across two widths, ELEVEN measured breaks**, every row covered, two of them CONTROLS (D, I) and one a
FLOOR (F). **Break 4 is the vacuity door**: the chips drawn, pill-shaped, labelled and INERT (§82 break 2's shape, one
`pointer-events:none`) leaves B, C, E, G and I all green, each truthfully reporting a perfectly shaped 44px control nobody can
press. **Break 2 is what separates the two halves of the headline**: the expander removed leaves A **green** — the centre still
opens the card — and reds A2 and B alone, so A says the pill is wired and A2 says the band is real.
**THE 8px SEAM GUARD WAS BOUGHT BY A MEASURED REGRESSION IN A NEIGHBOUR'S FLOOR, and only the FULL
run could say so** (the 12-10b rule: a narrowed run hides what the change broke elsewhere).
`.hero-links .more` carries `margin:-14px -8px`, so its 44px band began at **exactly** the chips
row's bottom edge — gap 0px, which was invisible while the three figures were inert `<span>`s. The
moment they became controls with a 7px downward bleed, **§105 row A measured the breakdown link's
own band at `162x37`** — a 44px floor broken at both widths — and the chips turned up inside the
region §105 row D sweeps. Two rows of controls must not abut (§87's and §89's lesson), so the fix
is the space and **neither floor was re-aimed to get green**: `.hero-links`' `margin-top` went
14 → 22px, the link's band is 44px again, and the lowest chip's band ends **1px** clear of it. It
costs 8px (hero 226.8 → 234.8 at 390, 294 → 302 at 320; docH 2029 → 2037 and 1955 → 1963) and
pushed nothing off the first screen. **The first version of that fix moved NOTHING**, which is a
finding rather than a preference: `margin-bottom:8px` on `.hero .chips` is ADJACENT to that 14px
and vertical margins COLLAPSE, so the browser took max(8,14) and every box came back
byte-identical.
**THREE NEIGHBOURING ROWS WERE RE-AIMED, each keeping the claim it was bought for, and all three
were negative-tested after the re-aim.** (a) **§105 row D** asked for no other control within 5px
of either band, and the re-aim was **unavoidable rather than convenient**: the region is the band
+5px, so a control one row up is inside it **whatever band this dose takes** — measured, it trips
with the expander removed too. It now flags a control with a DIFFERENT ACTION, which is what makes
the overlap safe, and break 13 (§105's own unbounded `-110px`) still reds it naming
`CONTROL:Open`. (b) **§108 row D** pinned the band top FLUSH with the chips' bottom, which was true
only because §105's 14px padding and that row's 14px margin happened to be the same number; it
DERIVES the seam from the row's own declared margin now, and break 14 (`border-bottom:1px`, its own
break 3) still reds it at `links [45,45]`. (c) **§106 rows A, C and D** hardcoded `ctl.length === 2`
and the card now has five controls — the count is a FLOOR rather than an equality, which is a
generalisation and not a loosening, because `every` ranges over five and asserts strictly more;
what the equality also held (the number of links) is row B's `linkInks.length === 2`, untouched.
Break 15 (a genuinely faint chip) still reds A and C at `chip=1.72`, over five controls where it
used to watch two. All three row TITLES were corrected to what they now hold rather than left to
go stale.
**FOUR of the rows were findings about my own assertions or my own CSS rather than about the app.** (a) **Row D's first draft
asserted something its REGION could not see** (the 12-27b rule, in one of my own sweeps): it required four controls, counting
the breakdown link, and the sweep visits each chip's OWN x-range only — so the link answers at 320, where `Keep 78%` sits a
third line down, and **not at 390**, and the row failed a correct build at one width. Its floor is the three chips now.
(b) **Row D's `Share ›` half is FORCED BY CONSTRUCTION and is named rather than claimed as a guard** (the 12-13 rule):
`Keep 78%` is the only chip whose band is vertically adjacent to the links row and it is ~93px short of `Share ›`
horizontally at both widths — measured, even a `-40px` symmetric bleed never reaches it, so no edit to this expander can red
that clause; what the foreign-control clause really buys is a regression guard for the day something else is laid out under
this row. (c) **There was a row on FOCUS ORDER and it was CUT for the same reason**: `.hero` is a block and `order` moves only
flex and grid items, so paint order follows document order necessarily — the half that IS a claim about this change is that
each figure is keyboard-reachable at all, and that is row G's `tag === 'BUTTON'`, the common wrong implementation here being a
`<div onClick>`. (d) **`tapAt` dismissed only the card this band is about**, so break 7 (the figures wired to `Share ›`) left
that sheet covering the screen for every row after it and D reported `chips reached 0/3` while CONTROL row I reported a broken
link — about a build whose link is untouched. A contaminated red is worse than a missing one, because it reads as coverage;
with the cleanup fixed, break 7 reds A, A2 and H and leaves D and I green.
**The blind eval scored it 7 against a predicted 7 — an exact prediction — and its two findings were
both about this band's own claims rather than about the app, so both were fixed the same night.** It
confirmed the headline off `HEAD~1` (all three pills `<span>`, `cursor:auto`, no `aria-label`, **42
real clicks, zero modals**) and the band by gesture rather than by declaration (the modal opens from
`dy −22 to +20 = 44px` at both widths, in 19-20ms). (a) **Row B read the DECLARED box where §105 row
A reads what the link ANSWERS for** — this band's own version of the mistake it had just repaired in
a neighbour. At 320 the three pills stack on a 38px pitch with 44px bands, so `Gross $864` owns only
**38px** of its 44, yielding its bottom 6px to `Taxes & deductions`, which paints later. Both clauses
are asserted now — declared 44px, AND whatever a chip yields to must be another control that opens
the same card — so the floor this app really holds here is *"44px of breakdown-opener"*, stated as
the measurement it is. Closing it per node means widening the row's 8px gap to 16, which costs 16px
of the first screen at 320 to buy nothing a finger can tell apart; break 16 (a layout change putting
`Share ›` under the chips) is what gives the new clause teeth. (b) **The header's "ZERO LAYOUT COST"
line was true of the BAND and false of the CARD** and said so in one breath; it separates them now,
because the seam guard is what grew the hero 8px. **Its third finding is worth the most and is FILED
rather than fixed** (`docs/nightly/ideas.md`, 6.7): the sheet this pill opens does not contain the
figure she tapped — `Taxes & deductions` appears nowhere in it, nor does `191`, and the three rows it
does show sum to **$192** against a pill reading **–$191**, with **7 of 16 seeds disagreeing by $1 in
both directions**. Pre-existing and verified on `HEAD~1`; §110 is what moved it from a memory test to
a tap. Both halves are Invariant 3.
**AND CI FALSIFIED A NEIGHBOUR'S ROW THAT THIS CONTAINER CALLED GREEN, which is the one direction a
local run cannot see and the THIRD time it has happened** (§92's screenshot mode, §76 row I's fold,
now this). The 8px seam guard pushes the whole page down 8px, which moved §100's named calendar cell
to the very bottom edge at 320 — and that row's anti-vacuity guard, `cellDrawn`, demanded the cell be
WHOLLY inside the viewport. Measured on the same build: `530.9-567.2` here and **`531.9-568.2`** on
the runner against a 568px viewport, so **1px of renderer difference** flipped the row while the
toast covered **0%** of the cell in both — the property the row exists for held at both ends. That
clause was stricter than its own purpose (refusing *"0% of a cell that is not on screen at all"*,
which is what the band's first probe measured), and a verdict decided by 0.2px is the 12-14b rule's
own definition of not-a-guard. It asks for a real overlap and a centre on screen now, and row A
pairs it with `cellMine`, so the cell must also ANSWER at that centre — strictly stronger than the
containment test it replaces, since an off-screen cell has neither. Negative-tested both ways: the
band's own scroll removed still reds row A at both widths (break 17, the original defect), and the
fraction clause made impossible reds exactly row A and nothing else (break 18).
**And two of my own declarations were measured rather than assumed.** `line-height:16px` PINS the `<span>`'s own line box
(30px with 7px of padding each side, so 16px) and is not a tuned number, because a `<button>` takes `line-height:normal` from
the UA stylesheet instead of inheriting — measured, `normal` renders the identical 30px in this font, so the declaration
**changes nothing today, is claimed by no row**, and what it buys is that the row cannot reflow on a font the webfont guard
(§30) already exists for. `text-align:inherit` was tried beside it and **DROPPED rather than kept as decoration**: a chip is a
shrink-to-fit flex item, so `center` and `start` resolve to the same pixels, measured. Read "2,106" until §109 MADE THE CALENDAR'S SHIFT-TYPE GLYPHS READABLE WITHOUT
LOSING THE CODE 2026-12-31b — §107's family sweep FILED the glyphs with three figures and an argument for leaving them, and
§107's own blind eval disagreed with that argument and won. Measured again before anything was written, keyed on each cell's
own DATE rather than on the glyph CHARACTER — which is what both earlier reads got wrong, because ☀ serves base AND
weekend-day and ☾ serves night AND weekend-eve, so a read keyed on the character reports four types as two. A glyph is drawn
for **SIX** shift types, not three, and **four of the six were under the 4.5:1 AA floor**, identically at both widths:
holiday ★ **2.27:1**, bonus-incentive ✦ **3.07:1**, **base ☀ 3.14:1** and weekend-day ☀ 4.53:1 in the cell but **4.48:1** in
the legend, whose card is a hair off-white; night ☾ (10.34) and weekend-eve ☾ (6.66) clear.
**THE HEADLINE IS THE ONE BOTH EARLIER READS MISSED: `base` IS Day (regular)**, the type every plain shift carries and the one
`sampleMix:'days'` seeds wholesale, and it sat at 3.14:1. This glyph is the ONLY sighted channel that says what kind of shift
a day holds — the cell otherwise shows a date and a dollar figure — so it is a different class from the `aria-hidden` column
key §107 fixed only in that a screen reader does reach the cell's own label. **Corrected 2027-01-01b by §111, which measured
that label**: it reads `"Sat Jan 02 2027, 1 shift, about $579 take-home"` and names **no type at all**, so that last clause is
true of the count and the money and false of the type — the glyph is the only channel for *what kind*, sighted or not, and this
is a STRICTER class than the line above claimed rather than a looser one.
**The dose is DERIVED and REMOVES A MISUSE rather than adding a token** (§106's and §107's rule, met the same way): `--clay`,
`--wheat` and `--money` are **FILL** tokens, and each already has an `-ink` sibling declared on the line beside it for text on
cream — `.cell .amt` has read `var(--money-ink)` all along, two nodes from the glyph — so each failing glyph takes the ink of
the token it already WAS, and `base`'s orphan hex takes `var(--muted)`, which is §107's own dose one surface over. Cell /
legend: holiday **2.27 → 5.92 / 5.87**, base **3.14 → 5.71 / 5.65**, weekend-day **4.53 → 6.10 / 6.04** (`--clay-press`),
bonus-incentive **3.07 → 5.07** at `#008038`, which is the ONE value here that is NOT a token. HUE DRIFT from the value each
replaces: **5.0 / 0.0 / 1.1 / 9.8 degrees**, which is what "hue carries the type, luminance carries the legibility" means as a
MEASUREMENT rather than as a sentence, and row C is what holds it.
**TWO of the four values were decided TWICE, one of them three times, and the night's sharpest findings are both about my own
reasoning rather than about the app.** (a) `weekend-day` took `--clay-press`, then `--clay-ink`, then `--clay-press` again.
The FIRST reason was *"inside each shared-glyph pair the day type stays lighter than the night type, and `--clay-ink` inverts
it"* — and it names the **wrong pairs**: base/night and weekend-day/weekend-eve are the DAY/NIGHT pairs and do **not** share a
character (one sun, one moon), so row C compared ☀ to ☾ and went red at both widths on a build that was right. The SECOND
reason was that `--clay-ink` separates the real ☀ pair better, measured as luminance contrast BETWEEN the two marks (1.07 at
press against 1.73 at ink) — and **that is the wrong instrument**, which the build's own blind eval found: two inks can be far
apart in luminance and closer in perceived colour. By ΔE76, the measure for *can she tell these two marks apart*, the ☀ pair
was **40.4** before, is **39.5** at `--clay-press` and **31.4** at `--clay-ink`, so the darker ink costs **9 points** of the
coding this band exists to keep where press costs **0.9**. Press, for a third reason, and the first two are recorded as wrong.
(b) **`bonus-incentive` is the one value here that is NOT derived, and the derivation rule is exactly why**: `--money-ink` IS
`.cell .amt`'s ink, the money figure drawn directly beneath the glyph in the same cell, so taking the token's `-ink` sibling
made the category mark **byte-identical** to the amount beside it — ΔE **0.0**, reading as a stray piece of the dollar figure,
and it SHIPPED that way for one deploy. There is no second green text ink in this palette: `--sage-ink` collides with the NIGHT
moon at ΔE 3.5, and every value within 8 degrees of the original hue that clears AA sits inside ΔE 13.5 of `--money-ink`.
`#008038` is a new one-off and is stated as one — hue 146 against 156, AA 5.07:1, ΔE **26.4** from the amount.
**The guard that was missing is row J**: no two inks a cell draws may be perceptually the same, SCOPED to what can be confused
— pairs sharing a CHARACTER get a floor of 20 (shipped minimum **39.5**, because colour is their only discriminator) and every
other pair a floor of 5 (shipped minimum 8.9, where the shape already separates them). Its own first draft used one floor of 10
and went red on a correct build, on `weekend-day` ☀ against `weekend-eve` ☾ at **8.9** — the third time in one night that a
row of mine was wrong about its own claim. Break j1 restores the shipped defect and reds J at both widths; break j3 gives every
type a unique glyph and reds J alone, the anti-vacuity door for the floor of 20.
**What the eval was right about and this did NOT fix**: at the size these marks really render (~1.6mm on a phone) the change is
close to imperceptible, and the grid still asks a 9.5px hue difference to carry half the meaning. Distinct SHAPES per type —
six types across three characters today — plus the missing `Day (regular)` legend row (5 rows for 6 types, pre-existing) are
the structural answer, and both are filed in `ideas.md` rather than done here.
**ZERO cost, measured against the build before in a worktree rather than claimed**: the same six seeded cells read
`~$579 / ~$673 / ~$687 / ~$733 / ~$869 / ~$719` on BOTH builds, with docH (1816 / 1729), the calendar's own `scrollHeight`
(6687 / 5857) and the 481 `.plus` marks byte-identical — the whole diff is four declared inks. There is deliberately **no
geometry row**, because a colour cannot reflow a box and such a row would be forced by construction (the 12-13 rule, §107's own
ruling applied rather than re-learned).
**Display only (Invariant 3) — and this band needs a row for it where §107 did not.** §107 changed a CSS declaration; this
changes four `color` fields inside `DIFF_DEFAULTS`, which lives in the `differentials` CORE region and IS
`PERSONA_PRESETS.healthcare.differentials` **by reference**, so an edit here is one keystroke from `amount`. Nothing in the
wage math reads `color` (123 core exports, zero readers). Row H pins all six seeded cells' figures as STRINGS, and `holiday`
is a 1.5× multiplier, so the realistic creep moves `~$869`; break 6 is that creep and reds **H alone**.
**The OTHER half of the dose is the MIGRATION, and it is the half that touches her data** — see the `tests/core.test.mjs` row
above for the sixteen unit rows and four breaks. Row G here is the WIRING half (§66's two-halves shape): a blob carrying the
2026-10-03 colours, which is what every real device carries, must render the NEW ink. Row I is the control from the other end,
read off the PERSISTED blob past the 500ms debounce rather than off the DOM, because the migration writes back on the next
save and the blob is the copy that outlives the load.
**Nineteen assertions across two widths plus two migration rows, ELEVEN measured breaks**, every row covered, three of them
CONTROLS (A2, E, I) and one a FLOOR. **Two rows had to have breaks written FOR them and one prediction in the band's own
comment was wrong.** Break 4 — `--wheat-ink` redefined in `:root` alone — was predicted to red C and reds **B** alone, because
the four values are LITERAL hexes rather than `var()` references, so B is the row that keeps the glyph in step with the token
it is supposed to BE. What earns C is **break 10**, a design refresh moving the TOKEN and the glyph literal TOGETHER to a
green: B stays green (literal == token) and C reds, and it is the only shape that can, since any single-colour edit reds B as
well. What earns A2 is **break 11**, the calendar cell FROSTED to match the glass sheets — a plausible design change that
touches no ink — which reds **A2 alone while row A still reports 5.92:1**: the figure survives and the guarantee behind it
does not (§107 break 10's shape). **Break 9 is the vacuity door**: the glyphs drawn, readable and UNTOUCHABLE (§82 break 2's
shape, one `pointer-events:none`) reds **D alone** while A, B, C, E, F and H all stay green, each truthfully reporting a
perfectly legible mark nobody can reach. And **break 3 — `base` left behind, the type nobody had named — reds A, B and G but
NOT F**, because Day (regular) is the one glyph-bearing type with no legend row, so the legend render structurally cannot see
it.
**What this does NOT fix is stated rather than left for the eval.** `.cell .plus` — the `+` in every empty day cell — was
re-measured on its own real ground at **1.54:1 across 481 instances** and is deliberately untouched: it is a different
declaration with a different argument (it says *nothing here*, where a glyph says *what*), its cell already carries a 16.98:1
day number and an aria-label reading ", no shifts", and darkening 481 marks changes the grid's whole texture, which is a design
change and not a legibility one. It stays in `docs/nightly/ideas.md` with that reasoning and this figure, which is what that
item asked for; read "2,090" until §108 MADE THE PAYCHECK CARD'S TWO CONTROLS LOOK LIKE CONTROLS
2026-12-31 — §105 gave `See the full breakdown ›` and `Share ›` a 44px target and §106 gave them the card's own secondary ink,
and §106's own fix is what removed the last difference: measured at both widths before anything was written, on a day holding
one 12h night shift at a $62 base, both links resolved **`12.5px / 600 / rgb(154,157,171) / text-decoration none`**, which is
byte-identical to `.hero .lbl` — the quiet label two lines up — so after two nights on these two links the only thing on the
card saying *this is a control and that is a label* was the trailing `›`.
**THE FAMILY WAS MEASURED BEFORE THE DOSE** (§107's own rule, applied the night after it was written): every control on the
first screen was walked at both widths and the ones with no background and no border kept. Every other word-shaped bare text
control in this app distinguishes itself by **HUE** — `.edit-link`/`.link` sage, `.danger-link` red, both `button.opt` indigo
— or by an **UNDERLINE**, or by being one half of a segmented control (`Month`/`Year` in `.viewseg`, where the lit sibling is
filled). These two are the ONLY ones whose ink is the same token as the label beside them, so unlike §107's 112-instance
column key the family here really is one declaration — stated as the measurement it is rather than as a hope.
**The dose is DERIVED and already in the app**: `.sheet button.opt` and `.sync-banner button.opt` both carry plain
`text-decoration:underline`, and the boot watchdog's own *Copy error log* button is `#9A9DAB` + underline on a dark ground,
which is byte-for-byte the combination that shipped. Plain, with no `text-underline-offset`, because that is what the two
`.opt` rules take; neither string carries a descender today, which is a fact about the copy rather than a property relied on.
**ZERO layout cost, measured and not claimed**: both link boxes, the row box, `.chips`' bottom, `.hero`'s height, `.whatif`'s
top and docH (**1921** at 390, **1955** at 320) are byte-identical to the build before at both widths, and the blind eval
re-verified that independently on its own seed. The plausible wrong implementation is **not** free — `border-bottom:1px`
grows the border box 44 → 45px and the row 16 → 17 (break 3). Display only (Invariant 3): one CSS declaration, no expression
moved, the extracted core **byte-identical**, and there is deliberately **no row in the wage-core-creep direction**, because
this band changes one value and prints no string at all (§106's own ruling, applied rather than re-learned).
**Sixteen assertions across two widths plus a stylesheet row, SIX measured breaks**, every row covered and four of them reding
exactly one row (2 → B, 4 → C, 5 → G, 6 → the FLOOR with E). **Break 6 is the vacuity door and the whole argument for the
FLOOR and row E**: the links drawn, underlined, labelled and **INERT** (§82 break 2's shape, one `pointer-events:none`) leaves
A, A2, B, C and D all green, each truthfully reporting a beautifully decorated control nobody can press.
**TWO of the rows were findings about my own assertions rather than about the app.** (a) **A2's bar was a CONSTANT**, which is
the 12-24b rule arriving inside one of my own rows: a rule spans the CONTENT box inside a clip of the BORDER box and §105 put
8px of horizontal padding on both links, so the painted fraction is `content / border` by construction — 144.3/160.3 = **0.900**
for the breakdown link and **41.52/57.52 = 0.722** for `Share ›` — and a single 0.80 bar therefore passed the long control and
**failed the short one on a correct build, at both widths**. Each element is measured against its own expected fraction now,
which is strictly stronger than a threshold. (b) **A2 cannot tell a text decoration from a hairline**: break 3 paints a 1px
`border-bottom` across the whole 44px band and A2 stays **green**, because a border inks its row at 1.0 and clears any bar
derived from a content box — so A names the mechanism, A2 that a rule is painted, and D that it cost no box, and none of the
three is redundant. A2's label clause also bites at **390 only** (`.hero .lbl` fills its box there and 131 of 236px at 320), so
row C is what holds that property at both widths; both comments are corrected in the file rather than papered over.
**The blind eval scored it 7 against a predicted 7 — an exact prediction — and it confirmed the painted half off a pixel diff
against `HEAD~1` at both widths**: a **1.0px** rule in two runs of exactly the two TEXT widths (144.3 and 41.7, not the
160.3/57.52 padded bands), at 5.15:1, with the entire diff being those three device rows and nothing else; both controls still
open what they name (4/4) and §105's band reads 9/9. **Its finding overturns the bet's first clause at the level of the CARD
rather than of its text, and it is PRE-EXISTING**: among the card's eleven text leaves the two underlined ones are the two
tappable ones with no false positives, but the card also carries three filled 999px pills — `Gross`, `Taxes & deductions`,
`Keep 78%`, `background rgba(255,255,255,.08)` — which in this app's own visual language **are** buttons (`.btn-primary`, the
shift-type `.chip-sel` row), and a real click at each centre does **nothing**, 0 of 3, byte-identical on `HEAD~1`. So the
loudest *press me* shapes on this card are inert and they outrank a 1px underline. Filed in `docs/nightly/ideas.md` at 7.5
with the eval's own cheaper dose — tap `Taxes & deductions –$191` → the breakdown that itemises it — rather than patched at
the end of a run; read "2,074" until §107 MADE THE CALENDAR'S WEEKDAY KEY AND ITS ESTIMATES LINE READABLE
2026-12-30b — §106 closed a **0.02** miss on the hero's two controls, and its own blind eval named what that night had
not even looked at: `.disclaimer` at **2.47:1**, *"the worst real sentence in the app"*, in no pool item at all. So this run
did the thing the rule it wrote that night says to do and **measured the FAMILY before spending the night** — every
text-bearing leaf on the first screen at both widths, 1,195 of them — and the family was bigger than the item.
**`#A8A498` is an ORPHAN HEX at exactly two declaration sites**, no var and no comment defending it, and both land on the
calendar: `.disclaimer` (2.47:1, one instance) and **`.dow div` (2.49:1, 112 instances)**, the `S M T W T F S` key across the
top of the grid. So the headline is the one the pool missed: the faintest real string in this app was not a sentence, it was
the **COLUMN KEY of the surface she taps to log a shift** — and that row is `aria-hidden="true"`, so unlike every other
string this loop has graded for contrast it has **no second channel at all**. A screen reader never meets it (the cells carry
their own labels); if a sighted nurse cannot read it she counts columns to find Saturday.
**The dose is DERIVED and REMOVES a one-off rather than adding a token** (§106's rule, met the same way): `var(--muted)`
(`#6B665C`) is this app's own body ink, already on `.yrow .yd` one view over and on the breakdown's own rows, so after the
change `#A8A498` appears **nowhere in `index.html`** but the two comments recording it. Measured on each site's own rendered
ground at both widths: the key **2.49 → 5.71:1** and the sentence **2.47 → 5.65:1**.
**ZERO layout cost, measured and not claimed**: docH (2078/2010), the calendar's own `scrollHeight` (6687/5857) and every box
are **byte-identical** to the build before. There is deliberately **no geometry row** — a colour cannot reflow a box, so such
a row would be forced by construction (the 12-13 rule, §106's own ruling applied rather than re-learned) — and for the same
reason **no row in the wage-core-creep direction**, because this band changes one declaration value at two sites and prints no
string at all. Display only (Invariant 3): the extracted core is **byte-identical**.
**THREE render sites, and TWO of them this method cannot grade.** `.disclaimer` also renders inside the breakdown modal
(*"Estimates for planning. Always verify against your real paystub."*) and inside the feedback sheet (*"Please don't include
passwords or sensitive personal info."*), and both of those are **GLASS**, where a computed composite reads about 0.7 of a
ratio optimistic and a screenshot mode came back 72% locally against **35%** on CI (§103 row F, §92). So this band grades the
OPAQUE one and carries the other two with **row F**, which pins all three renders to the **same declared ink** — §103 row J's
shape, so a surface that cannot be graded can never be degraded on its own, and the day the glass family is fixed all three
move together. Break 5 makes the ink conditional on the calendar site and reds F **alone**, the glass copy left behind at
2.49:1.
**Row A2 is the METHOD asserted rather than assumed, and break 10 is what earns it**: frosting the sticky month head to match
the top bar — a plausible design change, not a sabotage — reds **A2 alone while row A still reports 5.71:1**, so the figure
survives and the guarantee behind it does not. It is calibrated in the same row against a figure this suite already records
independently, §76 row A3's **7.23:1** for the hero number.
**ROW D WAS A FINDING ABOUT MY OWN READ, at one width only.** Its first draft reported **`0/112 drawn` at 320** about a key
that renders perfectly: `.dow` is a STICKY header inside the calendar's own scroll container, the card opens ~850px down, and
`document.elementFromPoint` answers only for coordinates inside the **WINDOW** — so on a 568px screen every one of the 112
keys sat in the scrollport and outside the viewport. The faithful state is the one where she is looking at the grid, so the
card is scrolled into view before anything is read (14/112 drawn at 390, 7/112 at 320). That is the 12-27b/12-25b rule
arriving in a row of mine for the second time in four nights.
**Fifteen assertions across two widths plus one cross-surface row, TEN measured breaks**, every row covered and **five of
them reding exactly one row** (2 → B, 4 → C, 5 → F, 8 → D, 10 → A2). Two are worth keeping beyond this band. **Break 4 is
what earns CONTROL C**: darkening the `--muted` TOKEN itself leaves B green — the ink really is `--muted` — while C fires at
`key max 17.73:1 vs day number 16.98:1`, so B structurally cannot tell a global token change from a correct build, and C is
the row that refuses a key as dark as the data it labels. **Break 9 is the vacuity door**: the sentence rendered as an empty
string reports a perfectly healthy **5.65:1 about `""`**, which only the word-character clause refuses (the 12-28b rule).
Break 6 — the key drawn, readable and INERT — reds D, A, A2, B and C together, which is that same rule met properly: each
absence row reds **itself** rather than leaning on the floor.
**What this does NOT fix is stated rather than left for the eval, and the reasoning is the part to argue with.** The same
sweep found two FAINTER families on this card and both were deliberately FILED with their figures: `.cell .plus`, the `+`
affordance in every empty day cell, at **1.50:1** across **487 instances**, and the three legend glyphs at **2.25 / 3.04 /
4.48:1**. Neither is a string that carries information — the `+` sits in a cell whose own day number (16.98:1) and aria-label
say everything, and the glyphs are colour-coded **by shift type**, so their ink IS the coding — and darkening 487 glyphs
changes the whole grid's texture, which is a design change and not a legibility one; read "2,059" until §106 MADE THE PAYCHECK CARD'S TWO
CONTROLS READABLE 2026-12-30 — §105 gave `See the full breakdown ›` and `Share ›` a 44px target, and its own blind eval
measured the other half of the same pairing: that link had become the easiest thing on the card to HIT and was still the
faintest to READ. Measured at both widths before anything was written, off real screenshot pixels: `#8E92A0` on the hero's
own rendered ground `rgb(34,48,31)` is **4.48:1** against the 4.5:1 AA floor — and the clip's modes came back
**byte-identical to the declared values** (ink `142,146,160` over ground `34,48,31`), because this card is fully opaque
with **no `backdrop-filter` anywhere in its ancestor chain**, which is the property that makes a computed composite exact
here and is exactly what §103 row F had to refuse on the glass sheet.
**THE 0.02 IS NOT THE FINDING, and re-driving the headline is the only reason the one that is got found** (the 12-29
rule, applied the night after it was written). Walking every text-bearing leaf in `.hero` at both widths: the two things
she can **TAP** sat at **4.48:1** while the faintest thing she can only **READ** was **5.15:1**, the figure 7.23:1 and the
chips 7.81:1 — so the only two controls on the paycheck card were **the faintest text on it**. That is a hierarchy
inversion rather than a standards miss, and it is what makes one hex value worth a night.
**The dose is DERIVED and never tuned**: `#9A9DAB` is this app's ink for the primary quiet LABEL on a `--hero` ground,
already at five sites across its three dark cards (`.hero .lbl`, `.hero .ex-note`, `.hero-stats .k`, `.takehome .k`,
`.pl-money .k`), and `#8E92A0` was the only value in that family on a **CONTROL** — so this REMOVES a one-off rather than
adding a token, and after the change that hex appears nowhere in the file but the comments recording it. Stated precisely
because it was checked rather than assumed: two further inks sit on dark grounds, both of them SUB-lines, and `#7E8290`
(`.takehome .s`, plus the onboarding sample's caption) measures **3.63:1** — further under AA than either token the
`--muted` pool item names, pre-existing, a label rather than a control and on another card, so it is FILED there rather
than swept into a band about the hero's controls.
At **5.15:1** the controls clear AA and stop being quieter than the labels beside them. Row B holds that as an identity
(byte-for-byte equal to `.lbl`'s resolved ink), and break 2 — `#A8ACBA`, which clears AA at 6.14:1 and is a seventh token
— reds **B alone**.
**The METHOD is asserted rather than assumed (row A2)**, which is §103 row F's lesson applied rather than relayed: a
screenshot verdict is a coin flip on the renderer (§92 measured one at 72% locally and **35%** on CI), so what this band
asserts is the *structural* property that makes a computed composite exact — the card's own background fully opaque and
an empty `backdrop-filter` chain — calibrated in the same row against a figure this suite already records independently,
§76 row A3's **7.23:1** for the hero number. The pixel read is tonight's diagnostics and lives in the comment above the
rule.
**TWO of the seven breaks disproved comments of my own, and both are recorded in the code rather than papered over.**
(a) Break 4 ends the inversion by **dimming the labels** — the vacuity door row C exists for — and it reds **B as well**,
which I had not predicted: B pins the controls' ink to `.lbl`'s, so dimming `.lbl` breaks the identity from the other
end, and B therefore holds *"derived from a label that is itself readable"* and not merely *"derived"*. C is what NAMES
the inversion (`faintest control 5.15 vs faintest label 4.48`); B is what catches it first. (b) Row E shipped with the
reason that lightening `--hero` "clears AA too", and break 5 measured the **opposite**: this ink is LIGHT on a DARK
ground, so raising the ground's luminance closes the gap from the wrong side and every ratio on the card gets **worse** —
at `#3A4F34` the controls read **2.88:1** and the faintest label **3.32:1**, reding A, A2, B, C and E together. The row
stays, because the ground is still the wrong lever and is shared by all three money cards and is the brand colour Pat
picked on 2026-10-03; it is now the wrong lever in the opposite direction from the one I assumed.
**The FLOOR (row D) is measured from both sides and that is the whole argument for it**: `getComputedStyle` keeps
answering for a `display:none` element, so this band's own first draft had a presence-only floor that would have let
every row report a readable control on a card that paints none. It asks whether both controls are **drawn and take their
own centre** now, and under break 6 (the links hidden, `drawn [false,false]`) and break 7 (drawn, labelled and **INERT** —
§82 break 2's shape, `centre [false,false]`) rows A, A2, B, C and E **all stay green**, each truthfully reporting a
5.15:1 control nobody can see or press. It overlaps §105 row G deliberately: an absent subject has to red each band's own
rows, not a neighbour's (the 12-28b rule).
**Fifteen assertions across two widths, seven measured breaks**, every row covered, three of them CONTROLS (B, E and the
second clause of C) and one a FLOOR. There is deliberately **no geometry row**: a colour cannot reflow a box, so such a
row would be forced by construction (the 12-13 rule), and §105's eight rows already hold the 44px band — measured anyway
and byte-identical. For the same reason there is **no row in the wage-core-creep direction**: this band changes one CSS
value and prints no string at all, so there is nothing here that could grow a `$`. Display only (Invariant 3): the
extracted core is **byte-identical**. **What this does NOT fix is stated rather than left for the eval**: after the
change the two controls are *typographically identical* to the card's labels — same 12.5px, same weight 600, same ink,
no underline — so the only thing distinguishing a control from a label on this card is the `›`, where the app's own
pattern for a quiet control (`.sheet button.opt`, `.sync-banner button.opt`, and the boot watchdog's own `#9A9DAB`
underlined button on a dark ground) is an underline. That is a separate finding with its own measurement and belongs in
`docs/nightly/ideas.md`, not in a colour change; read "2,040" until §105 GAVE THE TWO HERO LINKS THE TAP
TARGET EVERY OTHER `.linklike` IN THIS APP ALREADY HAS 2026-12-29b — `See the full breakdown ›` is the
control she taps RIGHT AFTER reading the check, the next step of the one flow the hero exists for, and
this morning's §104 eval filed it as its own stated WISHED. **Re-driving the pool's headline off the
same instrument the fix would be judged by both understated it and misread it** (the 12-29 rule,
applied the day it was written): the pool said `144 x 16 px` with `::after` **inset 0**, and there is
**no `::after` at all** — `content:none`, `padding:0px`, `min-height:auto` — so the band IS the text
box, 144.3x16 for the breakdown link and **41.52x16 for `Share ›`**, which is under the 44px floor §87
row D and §89 row E hold on **both** axes and which the pool never named. A deterministic 15-tap grid
around the breakdown link's own centre registered **1/15 at 390 AND at 320**: only the dead-centre tap,
because ±8px of drift is already off a 16px box (`0,-10` lands at y417 against a box starting at 419).
**The dose is this app's OWN pattern rather than an invention**: `.edit-link` and `.danger-link` carry
`padding:14px 8px;margin:-14px -8px;min-height:44px` for exactly this, four other `.linklike` sites
carry it inline, and these two are the last that never got it — `.edit-link`'s own comment names the
defect in as many words (*"`.linklike` has no padding at all, which on a phone is a ~16px target"*).
**14 is ONE figure doing two jobs** (§104's framing): it is the padding a 16px line needs to reach 44
(14 + 16 + 14), and it is exactly the gap from this row to `.chips`' bottom edge at both widths, so the
band is **FLUSH** with the chips and overlaps nothing — §104 row G's bound re-derived for a row with no
pill to sit inside — while below it stays inside the hero's own padding with **25px to spare** before
`.whatif`. Row B's gesture is that same 14px, outside the old band at both widths (half-height 7.5) and
inside the new one at both (21.5), so the revert is red at both widths rather than at one. After:
**162x44 and 58x44**, and **14/15** on the same grid.
**ZERO layout cost, measured and not claimed**: the row box, `.chips`' bottom, the hero's height,
`.whatif`'s top and `docH` are **byte-identical** to the build before at both widths (row 306x16 /
236x16, docH 1921 / 1955), because the negative margin cancels the padding exactly. **The two
half-doses are each wrong in their own direction, which is §87's padding-is-hit-area lesson arriving
from both ends at once**: break 2 drops the padding and `Share ›` is still **42px wide** while both
labels SHIFT 8px outward (content 34..356 in a row 42..348); break 3 drops the margin and the row goes
**16 → 44px**, the hero +28 and docH **1921 → 1949 / 1955 → 1983**. Display only (Invariant 3): one CSS
declaration, no expression moved, the extracted core **byte-identical**, and there is deliberately **no
row** pinning a figure, because a tap target cannot re-price a card and such a row would be forced by
construction (§104's own ruling, applied rather than re-learned).
**Nineteen assertions across two widths, ten measured breaks**, every substantive row covered, five of
them CONTROLS (C, D, E, F, H) and one a FLOOR (G). **This change makes the hero the SECOND place in the
app where two bleeding controls sit side by side** — §89's comment said the day-sheet row was the only
one, and that comment is corrected in `index.html` rather than left to go stale — so row C sweeps the
seam rather than checking for overlap: break 5 (`-28px`, the plausible "make it wider") leaves the two
bands **1.09px apart at 320** with **7.15px of the breakdown link's own box answering as `Share ›`**,
which is later in document order and therefore wins that band (§89's rule re-met in a new place).
Break 4 (`-30px`, the unbounded "make it bigger") reds E by putting the band's top at **325.8/389
against chips ending at 341.8/405**, and break 10 (`-110px`) reds D with `CONTROL:Open` at 390 and the
`+ Log a shift` FAB at 320 — D states PROXIMITY rather than swallowing on purpose, because `.whatif`
paints over anything that reaches it, so a band that has grown past the hero is CLAMPED by the sweep
and looks innocent.
**ROW C WAS A FINDING ABOUT MY OWN ASSERTION TWICE OVER, and both halves matter.** It first read the
**CONTENT** box, which a wider dose does not move at all, so break 5 would have passed it; and it
compared exactly, so the sweep's whole-pixel steps from a fractional centre made it fail by **0.15px on
the REVERT** — a build that is correct for that clause — which is the 12-14b lesson arriving in one of
my own rows. It reads the BORDER box with a 1px tolerance now, and that tolerance is the instrument's
granularity, not the app's slack. **And break 7 failed ZERO rows, which is a finding about the fix's
own comment** (the 12-10b rule, by the zero-rows door): `min-height:44px` changes nothing today,
because 14 + 16 + 14 is already exactly 44 — it is defence in depth against a font that renders this
line under 16px, it is claimed by no row, and the comment says so rather than implying the floor is
declared. **One property is deliberately NOT claimed and is named rather than left for the eval**: the
dose is scoped to `.hero-links .more` and no row holds that scoping, because below 920px `.topnav` is
`display:none` and every other `.linklike` reachable on a phone already carries its own geometry
inline, so a mobile row structurally cannot see the over-reach.
**The blind eval scored it 7 against a predicted 7 — an exact prediction — with both clauses PASS at
both widths, and it measured the tail the figures only implied.** It built `HEAD~1` in a worktree and
read the same absolute pixel on both, which is what makes this like-for-like rather than a layout
shift: the glyph box sits at the IDENTICAL y on both builds (355.8 at 390, 419 at 320), the vertical
tolerance about its centre went **−8…+6px (15px) → −22…+20px (43px)**, and its own 15-offset thumb
grid went **4/15 at both widths → 15/15 at both**. The bet's own pixel, 14px above the centre,
returned **`DIV.hero`** on the previous build — a node with no handler, so it genuinely did nothing,
no scroll and no feedback — and opens the breakdown on this one; every previous-build miss returned
that same node. It re-verified the zero cost independently on its own seed (docH, hero height and
`.whatif`'s top byte-identical), confirmed a swipe starting on the band still scrolls and opens no
modal, and confirmed `Share ›` still opens from its own centre with no overlap. The 7 and not more is
the deduction the prediction named: nothing here is perceptible until a tap that used to miss lands.
**Both of its findings are PRE-EXISTING and were FILED rather than fixed**, which is this file's own
rule and not a dodge — it found **no new defect attributable to this build** and no page errors.
(a) At **320** the Pattern lab's `Open` button is **entirely inside** the `+ Log a shift` FAB
(`Open` `x222.7 y504.5 w62.3 h34` against FAB `x165.6 y497 w138.4 h49`), so `elementFromPoint` at its
own centre and at ±8px all return the FAB and a real `mouse.click(254,522)` opens
**`Add a shift — Tue, Dec 29`** — a labelled, fully-drawn primary control firing a DIFFERENT feature's
primary action, which is the worst-shaped instance of the FAB P1 yet and its **seventh** confirmation
(`BACKLOG.md`); byte-identical on `HEAD~1`. (b) `See the full breakdown ›`'s own ink is **4.48:1**
(`#8E92A0` on the hero's rendered ground `rgb(34,48,31)`, off real screenshot pixels), 0.02 under the
AA floor — the method validated rather than asserted, because the same read returns the hero figure at
exactly **7.23:1**, the figure §76 row A3 already records. So the control she taps right after reading
the check is now the easiest thing on that card to hit and still the faintest to read; that pairing is
`docs/nightly/ideas.md`'s business, where it is one hex value in-family (the hero's own `#9A9DAB` is
5.15:1 on the same ground).
**The full-run roll-call's figure was one BEHIND its own record, in the DOC rather than in the suite**:
§104's entry says *"both say 104 now"* while the file read `all 103 sections` over a row enforcing
`SECTIONS.length === 103`, which was self-consistent and correct for 103 sections — so the drift this
time was the sentence, not the guard. Both say 104 now and this one is the sentence that is true;
read "2,023" until §104 GAVE THE PAGER
THE REACH ITS OWN STYLESHEET ALREADY INTENDED 2026-12-29 — `.period` is the only route to the next
paycheck and its two arrows are the smallest targets on the first screen, and the idea this came from
reported them as **22.1 x 24 px** against the 44px floor §87 row D and §89 row E hold for every other
control in this app. **That headline was partly an artefact of its own instrument, which re-driving it
before building is what found** (the 12-28 rule, applied rather than re-learned):
`.period button::after{content:'';position:absolute;inset:-10px}` has been there all along, so
`getBoundingClientRect` was reading the border box and missing the target entirely. Measured at both
widths before anything was written, by `elementFromPoint` rather than by a declaration: the real band
is **42.13 x 44 at 390**, which MEETS the floor, and **39.16 x 44 at 320**, which does not — so the gap
is real, **320-only**, and on the **x axis only**: 4.84px, not 22. The cause is that `width:24px` is a
flex BASIS in a tight row, so the arrows are USED at 22.13px and 19.16px.
**The dose is the expander's one number, -10px → -14px, and 14 is DERIVED rather than tuned**: it is
exactly the gap from the button's border box to the pager pill's own edge, so it is the largest band
that cannot reach anything outside the pager — row G pins that, and break 8 (`-60px`, the unbounded
"make it bigger") reds it **and row E** by reaching `CONTROL:Account menu`, the avatar CLAUDE.md says
must never be unreachable at any width, plus `Sign in`, `Send feedback`, `Share BadgeBudget`, and at
320 the other arrow (`OTHER-ARROW:125`). After: **50.13 x 52 at 390 and 47.16 x 52 at 320**, over the
floor by 6.13 and 3.16px rather than by §94's measured 0.9px squeak.
**ZERO layout cost, measured and not claimed**: the pill (205.7x52 / 165.89x52), the date label (2
lines, h34) and `docH` are byte-identical to the build before, because an absolutely-positioned
pseudo-element reflows nothing. **The plausible repair is not**: `flex:0 0 auto` restores the declared
24px, takes the date a THIRD line at 320 (pill **52 → 69px**, label h34 → 51, measured), buys only
44x44 — and does not make the GLYPH any bigger either way, because the arrow is an 18px character in a
box of either size, which is why no zero-cost dose can make this visible to a sighted user and why the
prediction was 6 rather than 8. Break 2 is that repair applied on top and reds row D **alone** at 320.
Display only (Invariant 3): one CSS number, no expression moved, the extracted core **byte-identical**,
and nothing in this band reads or prints a figure.
**22px is ONE figure doing two jobs, deliberately**: it is the radius the 44px floor asks for (row A,
nine points per arrow), and it is also the offset that is OUTSIDE the old band at both widths (21.06 /
19.58) and INSIDE the new one at both (25.06 / 23.58), so row B's near-miss gesture — a real
`mouse.click` 22px INWARD from each arrow's centre, which on the shipped build landed on the pill or
the date and did nothing — is red on the revert at BOTH widths rather than at one.
Seventeen assertions across two widths, **eight measured breaks**, every row covered, three of them
CONTROLS (C — each arrow still moves the period in its own direction, because "the band is bigger" is
cheap to satisfy by breaking the control it belongs to; D; E) and one a FLOOR.
**TWO of the rows were findings about my own assertions rather than about the app.** (a) Row C used
`page.click`, and break 6 (`position:static`, the "this `relative` looks unused" tidy) makes the Next
arrow's band swallow the Previous arrow **whole** — `{"OTHER-ARROW":225}`, every swept point — so
Playwright's actionability check turned the row into a **30s ABORT instead of a FAIL**, which is §§50
and 51's lesson arriving in a row written three nights after it was last cited. It is a real
`mouse.click` at the measured centre now, the faithful gesture (§86's ruling), and break 6 reds **ten**
rows and completes, its message naming the defect plainly: the Previous arrow moves the period FORWARD
(`Jan 26 → Feb 9 → Feb 23`). (b) Row E's sweep was a fixed ±35px grid, which **structurally cannot see
a band that has grown or moved** — break 8's 144px-tall band passed it, and the row reported a clean
sweep about a build reaching four other controls. The region is derived from the band's own box now
(+5px), which is this repo's own "a sample is only as good as the REGION it comes from" rule met in one
of my own rows for the second time in three nights.
**A third break earns its place by making a FIGURE lie**: break 5 (`pointer-events:none` on the band,
the §82 drawn-and-inert shape) leaves row A's reported band reading a correct **50.13x52** while all
eight non-centre points miss — so the arithmetic figure alone would have cleared a target that takes no
tap, and what refuses it is that rows A and B are hit tests and a real gesture rather than reads of the
stylesheet. Break 4 (`content:none`, the "this empty content looks redundant" tidy) is the same shape
from the other end. **The full-run roll-call also caught a figure that had drifted before tonight**:
its label read *"all 102 sections"* over a row enforcing 103, the same drift §77 caught on 12-15 and
§79 on 12-16; both say 104 now.
**What this does NOT fix is stated rather than left for the eval**: the arrow GLYPH is unchanged, so
nothing about this is visible until a tap that used to miss lands. A visibly bigger arrow is a
font-size change and therefore a layout cost on a row whose label already wraps to two lines at 320,
which is `docs/nightly/ideas.md`'s business and not a declaration's; read "1,992" until §103 SPELLED THE ACRONYM OUT
2026-12-28b — `Your paycheck math` is one tap from the first screen and names three deductions in plain
words, and the only acronym in it was the one that was never expanded. Measured at both widths before
anything was written, on a paycheck holding one 12h shift at $48: the row read `FICA Social Security +
Medicare — required, same for everyone –$44` in **both** renders, byte-identical, and
`grep -c "Federal Insurance Contributions Act" index.html` was **0**. So §64's gloss — which shipped to
answer *"what is this line?"* — did three quarters of its job and left the four letters undefined,
which is `nia-why-less`'s second acceptance line in as many words (*"no unexplained acronym (FICA
spelled out)"*), the canary that flipped on 12-28 and the only one of its three lines the app failed
— **and the one the blind eval then measured back to PASS**, with the three printed rows summing exactly
to the gap on Nia's own setups.
**The POSITION is a measurement rather than a preference, and row B is the only row that holds it.**
Five phrasings were driven at both widths in both renders before picking: trailing in a parenthetical
costs **zero** on the embedded card at 390 and **zero** in the modal at 320 (rowH 59/59 and 59/59,
byte-identical to the build before), where **leading** with the Act's name — which is the tidier
grammar, since the parenthetical's referent is the row's own bold label two words up — costs a line in
three of the four states, and giving it a sentence of its own costs a line in all four. The tie is
broken by WHAT SHE CAME FOR: *"Social Security + Medicare"* answers *"why is my take-home less"*, the
expansion answers *"what do the letters mean"*, and a nurse who reads one line of a gloss reads the
first (§83 row D's own ordering rule, applied one block up). Break 2 is the leading variant and reds
row B **alone**. Display only (Invariant 3): one string literal in `Breakdown`, `calc.fica` untouched,
not one expression moved, the extracted core **byte-identical** — and row D pins the gloss as carrying
no `$` **and no `%`**, because the tempting next sentence is *"about 7.65% of your gross"* and that is
a displayed figure (break 6 appends it and reds D). Row E is what keeps the expansion in the GLOSS
rather than the bold label: three earlier sections find this row by `/^FICA/`, and a 41-character bold
label wraps beside a right-aligned figure (break 5 puts it in the label **as well as** the gloss and
reds E alone). Thirty-three assertions across two widths and both renders, **eleven measured breaks**,
every substantive row covered, three of them CONTROLS — C (exactly one row carries the expansion, and
it is FICA, §64's control D re-asked), D and E. The budget is a **BUDGET and never a pixel**, because
where a 93-character string breaks is a coin flip on font metrics (the 12-14b lesson, which cost §101
row L and §80's tap guard a red row on a correct build): row G is derived from the longest OTHER gloss
rendering beside it on the same card, at most one line taller, and row I is the user-facing half — the
Take-home line still on screen without scrolling. **Row I is a 320 claim and is named as one**: at 390
that line sits 181px clear of the fold, so no realistic dose can red it there and it rides as a floor;
break 8 reds it at 320 **alone**.
**A FOURTH row was a finding the blind eval bought, and it is the sharpest of them: row F was grading
the WRONG SURFACE.** It was titled *"legible where it actually renders"* and read the embedded card
**alone**, computing the modal's figure and asserting nothing about it — and the method cannot grade that
sheet at all, because it carries `backdrop-filter: blur(20px) saturate(1.5)`, which `getComputedStyle`
does not expose. Compositing `backgroundColor` up the ancestor chain reports **5.11:1** there, while the
mode of the gloss's own last-line clip in a real screenshot reads **4.05:1 at 390 and 3.67:1 at 320** —
verified here rather than relayed, and the card's ground IS opaque (`rgb(255,254,254)` by the same read),
so the row is exact where it runs and was blind where it did not. The row NAMES its surface now. The
modal's figure is deliberately **not** asserted: §92 measured a screenshot-mode read coming back 72%
locally and **35%** on the runner over a glyph-dominated clip, and a verdict that is a coin flip on the
renderer is not a guard. What carries the glass instead is **row J**, which pins both renders to the SAME
declared ink, so the surface this method cannot grade can never be degraded on its own and the day the
family-wide fix lands both move together (break 11 makes the ink conditional on `embedded` and reds J
**alone**). The under-AA sub-lines themselves are **PRE-EXISTING and FAMILY-WIDE** — all four of that
sheet's glosses measure 3.67-4.08:1 — and are FILED rather than silently restyled, which is §86's own
recorded ruling about the neighbouring `--muted` dialog line: it belongs to a pass that owns every
dialog, not to an acronym expansion. `--muted` would not close it either (4.07:1 at 320, measured).
**THREE further rows were findings about my own assertions rather than about the app, and all three
came from ONE break.** Break 10 zeroes the figure, which `.filter(r => r[1] > 0.005)` drops, so the row
is gone — and row B **dereferenced** the absent gloss and took the whole run down with a `TypeError`,
which is an ABORTED RUN and not a failed assertion (§§50, 51, and the harness skill's first rule).
Worse, two rows passed **VACUOUSLY** on that build: row G's budget read a `null` height, which coerces
to 0 and clears any cap, and row H's identity compared two absent glosses and found them equal — while
the two FLOORs were red the whole time and said nothing about either. All three require a real string
or a real number now, so break 10 reds **twenty** rows and the run completes.
**And one break failed ZERO rows, which is a finding about its own FIXTURE**: break 3's first version
put the expansion on `['Pre-tax · retirement', calc.pre]`, whose figure is 0 on this seed, so the
filter dropped the row and the patch applied at a node nothing rendered — the 12-10b rule arriving
through the fixture door rather than through a masking sibling. Re-aimed at the Federal row, it reds C
and the modal's scope row at both widths, naming `2: Federal income tax || FICA`.
read "1,959" until §102 gave the way
back somewhere to LAND 2026-12-28 — §90-§95 built the undo pill and §99 made it survive a save, and
every one of them left the control REMOVING ITSELF on success: the row comes back in the pill's
slot, so the thing she just activated is gone. Measured at both widths before anything was
written, on a day holding one synced `7:00 PM · Night ×12h` beside a hand-typed row — focus the
pill (it takes focus, UA ring and all), press Enter, and `document.activeElement` is **BODY**, at
the top of a **1,303px** scroll column at 390 and **1,353px** at 320 — and the restore was
announced NOWHERE, `[role=status]` coming back **EMPTY** after a one-removal restore, so nothing
on the page said the shift was back. **The two-removal case is the sharper one and the filed item
had it backwards**: a second pill really is still on screen to receive focus, and focus went to
BODY anyway, so that is not a case that behaves differently — it is the same defect with a
tempting wrong answer beside it, and break 5 is that one-line answer (focus the surviving pill),
which reds row D **alone**. **The target is the ROW and that is the whole decision.** The obvious
candidate is the restored row's own `Edit` — §72b made the row a target, so there is a real
control at that spot — and it is wrong twice: §96's gate takes `Edit` off **every** row while one
is being corrected, so it is absent in a real state, and its accessible name is a verb where what
she needs is confirmation of what came back. The row's own text IS that confirmation and is the
sentence the pill's own label quotes, so focusing the row makes the restore audible **with no
second voice to disagree with the first** — `role="status"` was considered and refused for exactly
that reason (§81's lesson), which row H holds as a CONTROL and break 8 reds alone by adding the
sentence. `tabIndex={-1}` adds **no tab stop** (§79 row J's rule: the hazard is a focus order that
disagrees with paint order, not a programmatic target), so Tab still runs Close → `Edit` →
`Remove` → the chips, and break 3 (`tabIndex={0}`, the obvious way to make a div focusable) reds
row E's two halves at `DIV.row-item → BUTTON.edit-link` — a stop in front of every row's own
controls. Display only (Invariant 3): a `focus()` call, one attribute and two CSS declarations,
no expression moved, the extracted core **byte-identical**, and there is deliberately **no row
pinning the figure**, because focusing an element cannot re-price a card and such a row would be
forced by construction (the 12-13 rule, applied as §96 applied it to a scroll). **ZERO height
cost**, by construction rather than by measurement: an outline is painted outside the box.
**Thirty-three assertions** across two widths and seven driven states, **fifteen measured
breaks**, every substantive row covered, thirteen of them CONTROLS and one a FLOOR.
**TWO of the rows were findings about my own ASSERTIONS rather than about the app.** (a) The two
ring rows first read `matches(':focus-visible')`, which is the **browser's** heuristic and which
no edit in this app can move — a row forced by construction, the 12-13 rule arriving inside my
own band. They read the RESOLVED outline now, which is what this build actually decides, and that
re-aim is what breaks 6 and 7 earn: deleting the `:focus-visible` rule reds the keyboard-ring
CONTROL **alone** while `:focus-visible` still reads **true**, and putting the ring on plain
`:focus` reds the tap CONTROL **alone** at `outline solid 2px` behind her finger — neither of them
visible to the heuristic reading. (b) The on-screen row passed **vacuously on BODY** under break
1, because BODY has a rect too; it requires focus to be on the row first now.
**One break failed ZERO rows and it is a finding about the fix's own comment** (the 12-10b rule by
the zero-rows door): dropping `preventScroll` changes nothing, because the undo line holds the
removed row's whole slot (§90, §95), so the row is already on screen and `focus()` has nothing to
scroll to. That call is defence in depth, load-bearing the day anything stops holding the slot,
and claimed by no row; the comment read *"load-bearing rather than defensive"* and was corrected.
**Row I exists because the plausible simplification is invisible to every other row**: the trigger
is a fresh object each time rather than the bare id, so with an id the SECOND undo of the same row
sets a value the effect has already seen, React bails out of the re-render and focus is BODY again
— silently, on the second mistake of a sitting (break 9 reds it alone at `pass 1 id=9801 → pass 2
active BODY`). **The FLOOR and the persisted-blob row are claimed by NO break on purpose**:
nothing here touches the restore, so they are anti-vacuity for the absence rows and a guard on her
data against this band, not claims about tonight's change (§87 break 5's door). The revert reds
**eleven** rows, every one of them naming `BODY`; **The blind eval scored it 4 against a predicted 6 and FAILED the bet, and it was right about the
half this band could not see.** Its verdict on the sentence was that clause 2 (*"didn't have to
find my place again"*) is true and **was already true last night** -- the undo line holds the
removed row's slot, so `scrollTop` is identical across the undo on BOTH builds (0, 150, 260, 401
at 390 and 471 at 320, measured on each) -- while clause 1 (*"put me straight on the shift that
came back"*) was **false as anything a sighted person can perceive**: it diffed the rendered DOM
between the builds and found the whole delta to be `tabindex="-1"` plus the focus call, with the
focused row's resolved style **identical to the row beside it** (`outline: none`, `box-shadow:
none`, `background rgb(255,255,255)`, `:focus-visible` false after a tap). Its sentence is the one
worth keeping: *"on a day with three rows reading `7:00 AM · Day (regular) ×8h` I still cannot tell
which one came back, which is the whole point of 'straight on the shift'."* Both halves shipped the
same night. **The BEAT** (rows L and M): the restored row is marked for 1.1s in background and
box-shadow only -- zero layout, and under `prefers-reduced-motion` the tint is HELD rather than
faded, because a fade is the nicety and the signal is not -- read off RESOLVED style against the
sibling row rather than off a class name, and required to be GONE after the beat, because a
permanent mark reads as a selection this sheet does not have (break 13 removes the mark and reds L
at `shadow "none" vs sibling "none"`; break 14 never removes it and reds M **alone**). **The CLIP**
(rows J and K): the eval also drove the state every row above was blind to -- the sheet scrolled so
the PILL sits clipped at the port's top edge, which she can still tap -- and measured the row
coming back **20px hidden**, 56% visible at 390 and 75% at 320, with focus pointing at something
she could not see and `scrollTop` unchanged. The view is nudged by the MINIMUM now, derived from
the two boxes and only when the row is clipped (`scrollTop 117 → 97` at both widths, 0px hidden),
with break 11 reding J at `20px hidden` and break 12 -- the unconditional
`scrollIntoView({block:'center'})`, the tempting repair -- reding CONTROL K **alone** by moving the
view **191px at 390 and 138px at 320** under her in the ordinary case.
**Row K was VACUOUS twice before it could see that break, and both fixes were to its STATE rather
than to the row** (the 12-25b rule, twice in one band): at `scrollTop 0` the row sits in the upper
half of the port, so centring it means scrolling UP and clamps to a no-op -- break 12 passed a
build K exists to refuse. Parking the line mid-port is a no-op by construction for the opposite
reason, and with two rows on the day the line is only ~219px into the content, which is still the
upper half. It drives an EIGHT-row day with the LAST row removed and the line parked just inside
the port's top edge at `scrollTop 465` now, where centring is a real 191px move.
**`preventScroll` is DEFENCE IN DEPTH and this file over-claimed it TWICE** (the 12-10b rule by the
zero-rows door, in the same band): break 10 failed ZERO rows before the nudge existed, which the
first comment correctly recorded, and it fails ZERO rows AFTER it too -- the nudge has already made
the row whole, so the browser has nothing to scroll -- while the comment had been rewritten to say
it "is load-bearing now". What it buys is that the distance the view moves is OURS and derived
rather than the browser's own policy; it is claimed by no row, and the comment says so.
**And the class collided with one the app already had, which only the FULL run could say.** The
mark shipped as `.row-item.back` for one measurement, and `.back` is the sheet's CLOSE button
(`width:36px;height:36px;font-size:18px`), so every marked row took that rule's height and shrank
**45px -> 36px** for the 1.1s beat. Section 102's own rows stayed **green**: row L compares the
marked row's background and box-shadow to its SIBLING, and those genuinely differed. What caught it
was **five reds in section 95's column-height CONTROL** -- a row written three nights earlier about
a scroll column, red at `scrollH=1294 (was 1303)` at 390 and `1344 (was 1422)` at 320/wrapped --
and the deploy tip passing the same section 63/0 is what proved it mine rather than a flake. Row N
is that claim moved into this band (the marked row's height and font-size must equal its
sibling's), and break 15 restores the collision and reds **seven** rows: section 95's five plus row
N's two, at `marked 36px/18px vs sibling 45px/16px`.
**Row M was forced by the animation rather than by the code it names**, which break 14 said by
failing ZERO rows: `animation-fill-mode` is `none`, so a finished animation reverts the row to its
base style whether or not the class is still on it. Rather than record that as defence in depth,
the band now drives `prefers-reduced-motion: reduce`, where there is no animation to finish and the
class removal is the only thing that can end the mark -- row O, which is also the only thing in
this suite that exercises that branch at all, and break 14 reds its CONTROL alone.
read "1,958" until §101 told YEAR view what it is showing
2026-12-27b — the one calendar surface the loop had never touched, and the one that paints nothing it
explains. Measured at both widths before anything was written, on a year holding three example shifts in
one month, six examples beside two of her own in another and two of hers alone in a third:
`.cell[data-date]` is **0** there and `.cal-vscroll .glyph` is **0**, while **all three legends rendered
verbatim** — including `☾ Faded marks are examples, not shifts you logged`, which decodes a fade on a
screen with no marks to fade — and the hint beneath them read `Day amounts are estimated take-home.`
over a list of MONTH totals. The rows said nothing at all: `96 hrs · $6,672 · 8 shifts` for a month that
is three quarters the app's guess, **identical in shape** to `24 hrs · $1,488 · 2 shifts`, which is
entirely hers. So §73's fade, §74's legend and §76's clause on the paycheck all stop at the edge of this
view — and the §74 banner one node up has carried `calView!=='year'` since it shipped **for exactly this
reason**, while the three legends never did, which is the 12-16 rule arriving as a guard that was spelled
in one place and not in its three neighbours. Two halves of one change, and the split is forced by the
surface rather than chosen: year view has no glyphs, so **words are the only channel**, and the rows now
name the examples while the three legends and the unit in the hint stand down. **DERIVED, never a
template with a number poured in** (§76's rule), keeping §73's three honest states: an all-example month
folds the word into the noun — `3 example shifts`, the day cell's own aria wording, so the two surfaces
name the same thing the same way — a MIXED month keeps her count whole and names the examples beside it
(`8 shifts · 6 examples`), because six of her eight shifts really are hers and marking the row would be
the other lie, and a month with none says nothing (§71). Display only (Invariant 3): `yearMonths` gains
a count of ROWS carrying `SAMPLE_PATTERN_ID` beside the `n` it already counted, not one expression
moved, the extracted core **byte-identical** — and row F is what makes that a claim rather than a
comment, driving the SAME year a second time with `patternId` stripped from every seeded shift and
requiring all twelve months' hours and dollars to come back byte-identical (break 13 is the plausible
next edit — exclude the examples from the month total — and reds it). Row E pins the clause as carrying
no `$`, no `hrs` and no decimal, **scoped to the clause's own box rather than to the row**, because the
row legitimately carries both (§97 row H's lesson). **It costs NEGATIVE height on the one screen it
changes**, measured rather than claimed: docH **2245 → 2165** at 390 and **2384 → 2303** at 320, because
three legends about marks this view does not paint cost more than the two named rows gained (9px each at
390, 16px at 320 — one wrapped line, which is row M's bound). Twenty-nine assertions across two widths
plus a pure-function half, **seventeen measured breaks**, every one of the sixteen rows covered, five of
them CONTROLS — C (a month with shifts and no examples says nothing about examples), D (an empty month
is untouched), J (month view keeps all three legends, faded-marks line included), K's month half, and N
(the row still opens that month). The derivation is driven against `monthShiftLabel` **directly** and the
states against the DOM, which is §66's two-halves shape: the pure half proves the rule — including the
n=1 grammar no seed here reaches — and the DOM half proves it is WIRED; break 11 (`ex` never leaving the
memo) reds the DOM rows while the pure rows stay green, and break 2 (the count hardcoded to one month's
mix) does the reverse.
**FOUR of the rows were findings about my own assertions rather than about the app, and two of them are
new shapes.** (a) CONTROLS J and K were handed the YEAR view by an ordering slip their own comment
denied — `const inYear = … toYear101()` was declared above the month read while the comment on that read
said *"read BEFORE the switch"* — so both failed a correct build in both directions. (b) **The FLOOR
measured the fading boot splash.** `#splash` is `position:fixed; inset:0; z-index:9999` and is removed
**400ms after** its opacity reaches 0, and year view is reachable the instant the app renders, where
every other geometry band in this suite opens a sheet first and never meets it — so row L was FLAKY,
the same box (`604.0-664.0` at 390) coming back as `SPAN.yex` on one run and a classless `DIV` on the
next, and the `DIV` was `<div id="splash" style="opacity: 0">`. A hit test taken inside 400ms of boot
measures the splash and not the app; `boot101` waits for it to detach, and that is the one lesson this
band put into *Rules learned*. (c) **A DIFFERENTIAL row cannot see a change that moves both its terms**:
row M compared the clause-bearing row to a same-shape row without one, and break 10 — giving the clause
a block of its own — grows EVERY month row by a line, so the difference was unchanged and M stayed green
on a build costing ~19px a row at both widths. A per-width ceiling would be a constant that is right at
one width and wrong at the other (§100's rule), so the second clause is read off the element instead:
an inline-level box cannot take a line of its own. (d) **`element.click()` walks straight through
`pointer-events:none`** — row N used the programmatic call and break 9, the §82 drawn-labelled-and-inert
shape, PASSED it; it is a real `mouse.click` at the row's own centre now, so break 9 reds L and N
together while break 12 (the handler no-opped) reds N alone. That is this repo's own *"a selector click
succeeds where a finger misses"* caveat (§72b) met in a row of mine.
**One finding is PRE-EXISTING and FILED rather than dosed** (`BACKLOG.md` → the FAB P1, sixth
confirmation): year view replaces the grid with 12 tappable month rows and the FAB keeps its fixed rect,
so whichever row sits at its height loses its right-hand side — including the `›` chevron, the
affordance that says *tap me*. With December scrolled to the bottom edge the row is `604-664` against a
FAB at `x236-374 y593-642`, and sweeping the row returns `SPAN.ym`/`SPAN.ym`/`SPAN.yex` at x69/x116/x195
and **`BUTTON.fab` at x274 and x321**; at 320 the box is `492-568` against `x166-304 y497-546` and x222
and x258 are both the FAB. Scrolled to the page bottom instead, December sits at `y2-62` and its
chevron's centre resolves to **`avatar`** — the sticky top bar. Row L passes because the row's CENTRE is
still the row's.
**The blind eval scored it 6 against a predicted 7, and it overturned the build's own SECOND half
rather than its first — the half this file had just called a fix.** The bet's sentence was true
word for word on the row (`December 96 hrs · $6,672 · 8 shifts · 6 examples`, byte-identical at
both widths, the clause in its own `SPAN.yex` at 5.71:1), and the FIGURE in it is **gross wearing a
take-home label**. A day cell renders `'~' + fmt(t.g * keepRatio)` and a year row renders
`fmt(mm.g)`, so the first fix for the unit — `Day` → `Month amounts are estimated take-home.` —
turned a sentence that was true about CELLS into a false claim about MONTH TOTALS, which is worse
than the wrong unit it replaced. Measured on the eval's own seed: the December row read **$6,672**
where that month's eight day cells, each aria-labelled *"about $X take-home"*, sum to **$5,196** —
**28.4% high**; isolated to one 12h day shift at a $62 base, the hero reads `Projected take-home
$579` against `Gross $744`, the cell reads `~$579` and the row reads `$744`. This is the ONE screen
in the app that gives her a month total, the new clause is what makes a nurse read that row
carefully for the first time, and *"why is take-home less than gross?"* is this persona's own
stated confusion. Fixed the same night: each view names what its own figures ARE, in the
breakdown's own words (`Gross pay / before taxes & take-outs`), so the calendar and the paycheck
card cannot disagree about the term — and it is still display only, because what that month would
be after tax is `periodPaycheck` over a month's shifts, a new displayed dollar figure and a
dedicated session. **Row K was RE-AIMED rather than weakened** — it had pinned the literal
`Month amounts are estimated take-home.`, i.e. the defect — and now asserts that the year hint
names gross and never take-home while the month hint does the reverse, so either direction fails;
**row P is the pairing that makes the term a claim**, reading the same single-shift month in BOTH
views off the rendered DOM and requiring `$744` against `~$579`, with the keep ratio required to
be under 1 first so a tax-free setup cannot sweep it clean. Breaks 7, 16 and 17 are the three ways
to get it wrong (never switched, the first draft restored, the month hint relabelled) and each reds
K and P. **Two further findings were verified and FILED rather than fixed**: at 320 the FAB covers
the hero's starter-schedule clause — `.hero .ex-note` `x42 y530.5 w236 h34.8` against
`BUTTON.fab` `x165.6 y497 w138.4 h49`, **5 of 11 points along its first line returning
`BUTTON.fab`** — which is the FAB P1's fourth confirmation re-measured, PRE-EXISTING and already in
`BACKLOG.md`; and year view never says what an *example* IS, because the explainer that defines it
(`Your 12 example shifts look faded on the calendar…`) sits at y264 and is scrolled off by the time
a December row is in view, which is `docs/nightly/ideas.md`'s business. The canary run was
**5 passed / 6 run** with the one FAIL being the recorded `expected: fail`, and no pass→fail flip.
read "1,917" until §100 made the acknowledgement step OFF the day it sends her to
2026-12-27 — §99 named the route in the toast (`Shift removed. Tap the day again to undo.`) because
`.toast` is `pointer-events:none` since §88 and cannot carry a control, and its own blind eval then
measured what that sentence does to the surface it names: the toaster is `position:fixed` at
`bottom:22px`, so it lands on the calendar grid and the day it says to tap is one of the cells under
it. **The first probe got the STATE wrong and it looked exactly like a clean sweep** — a programmatic
`.click()` on a cell scrolls nothing, so the grid is below the fold and **10 of 10 driven cells read
`pct 0` with `elementFromPoint` returning `null`**, i.e. 0% of a cell that is not on screen at all. A
finger has to scroll the grid into view to tap a day, and `scrollIntoView` with `block:'nearest'` —
what a browser does when the tap is already near the bottom edge — puts the cell at viewport
**y617.1 at 390** (the eval's own figure, byte-identical) and **y531.3 at 320**, where the toast sat
at y598-642 / y484-546 and hid **24.9 of the cell's 46.3px (53.7%)** and **15.7 of 36.3 (43.2%)** for
the 3.6s it lives, having just told her to tap it. **COSMETIC and not a hazard, measured rather than
assumed**: `pointer-events:none` holds, so the centre returns `DIV.d` / `DIV.dots` and the tap goes
through — what is lost is sight of the target, not the target, which is why the dose is the toaster's
position and never its `pointer-events` (that declaration is §89 rows Q and R, and buying anything
with it restores the measured defect where a toast swallowed a tap aimed at `Save day`).
**DERIVED from the two boxes when it runs, never a constant** (the 12-24b rule): the toaster's height
changes with the sentence — 44px at 390, **62px at 320 where it wraps** — and a cell is 46.3 or
36.3px, so any tuned number is right at one width and wrong at the other; row E is what makes that a
claim, because a constant passes A, B, C and F. After: the toast sits at **y565-609 (lift 33px)** and
**y461-523 (lift 23px)**, the named cell is **0% covered at both**, and the total cells under the
toast went **14 → 7** in the 12-23 state, because the lifted band falls inside one grid row instead of
straddling two — so the lift covers FEWER days rather than trading one row for another.
**Bounded BY CONSTRUCTION, which is why it can never reach the top bar** (the avatar rule): the band
only intersects a cell while `cr.top` is inside it, so the most it can ask for is the resting offset
plus the toaster's height plus one cell plus the gap — **120px at 390 and 128px at 320**. The clamp at
40% of the viewport is defence in depth and is claimed by no row.
**SCOPED off the SAME `back` binding that decides whether the clause is printed at all** (§85's
one-binding-two-readers rule), so the toast can never step aside for a day it did not send her to,
nor send her to a day it is painting over; break 7 is the plausible tidy — lift off whatever cell is
under it, for every toast — and reds **both** controls, moving `Shift added.` by 87px at 390.
**One break was a finding about the FIRST BUILD rather than about the app, and it is the sharpest
row here.** That build derived the resting band by adding `lift` back to the measured box, which
silently assumed the CSS had applied it — so break 2, dropping the custom property, sent the effect
into an update loop that took the whole React tree down: **8 rows red reading `never reached that
state`, and NO `pageerror`**, so the band's own no-page-errors row stayed **green while the app was
dead**. An infinite update loop is invisible to this suite except as a missing node, which is worth
knowing beyond this section. The resting offset is captured once, before any lift, and held; the band
is rebuilt from it and from `height`, the only part of the box a lift does not move. That break now
reds row A **honestly** (`lift 0px, covered 55.3%`), from the other end than the revert does.
**Nine measured breaks**, every row covered, two of them CONTROLS and one a FLOOR — break 9 hides the
toast rather than moving it and reds the FLOOR while **row A stays green**, which is the whole reason
the FLOOR is here (§87 break 5's vacuity door). **TWO breaks failed ZERO rows and both are findings
about my own comment** (the 12-10b rule): the on-screen guard is terminated by the intersection test
(a cell below the viewport fails `restTop < cr.bottom`, one above fails `restBottom > cr.top`) and the
horizontal test only bites on a screen wider than the toaster's 400px cap — both are defence in depth,
both say what they mean at the call site, and both are claimed by no row. **Row C is the one honest
weakness and is named rather than left for the eval**: no single-clause edit here reds it alone,
because nothing in this band touches the cell, so it is anti-vacuity for row A — 0% covered is worth
nothing unless the cell under that 0% is drawn, hers at its own centre, and still opens the day.
**What this does NOT cover was stated rather than hidden, and the blind eval CORRECTED the second half
of it the same night**: when the named cell is not on screen at all there is nothing to clear and the
position is unchanged, so the sentence is unfollowable until she scrolls. That is unreachable through
the **calendar**, which is all the first draft measured — she must scroll the grid into view to tap a
day, and the scroll survives the sheet (**498/498 at 390, 596/596 at 320**). It is reachable through
the **other door**: `+ Log a shift` opens TODAY's sheet from scrollTop 0, and the eval drove it end to
end — remove, save, and today's cell sits at **y1003.4 at 390, 339px below the fold** (`elementFromPoint`
returning `DIV.card`) and **y1042 at 320, 474px below**, needing 671px and 758px of scrolling. The
recovery survives; *"right there to tap"* does not. **A probe here tried that door, read
`elementFromPoint` at the FAB's own centre as `DIV`, concluded it could not be opened and moved on** —
which is how the over-claim got written, and the lesson is that a door one probe failed to open is not
a door a finger cannot. Still not dosed, because closing it means scrolling the page under a finger
that has just left the primary button (§98's measured hazard one surface over). Filed; read "1,915" until §99 gave a removal she CONFIRMED a way back 2026-12-26b -- §90 put `Undo` in the slot the row left
and §91 made the X and the scrim restore it, which between them cover every way of LEAVING the
sheet except the one that means "yes". Measured at both widths before anything was written, on a
day holding one synced `7:00 PM · Night ×12h` beside a hand-typed row: remove the synced row, tap
the primary button, and a scan of every `button`/`a`/`[role=button]` on the page for
/undo|restore|put back/ returned **`[]`** under a toast reading `✓ Shift removed.` -- while the blob
had already lost the row AND written `feed-99@nursegrid` into `icsIgnored`, so NurseGrid stops
tracking that shift for good (the loss §66 exists to mitigate, reached by the one gesture that
means she is done). §91's own blind eval named exactly this as what was left, and five nights of
work on this control had all been inside the sheet. **The dose is NOT a new surface, which was the
item's own instruction -- "price the surface before the state".** The surface already exists: the
same `.undo-row`, with its slot-hold read off the removed row (§95), its bounded pill (§92), its
fixed left x out of the destructive column (§93) and its 57x44 target (§94). What was missing is
that it could not OUTLIVE the sheet, because `AddShiftSheet` is remounted per day
(`key={sheetDate}`, §72b) -- so the `{shift,at,slot}` entries now live in `App`, keyed by dateKey,
and are handed back down for that one day. One way back, not two that can disagree, and the route
is NAMED: the toast reads `Shift removed. Tap the day again to undo.`, quoted from the same `back`
value the save hands up, so the sentence cannot promise an undo that was not recorded (§85's
one-binding-two-readers rule). It cannot carry a control of its own -- §88 made `.toast`
`pointer-events:none` after measuring it swallow a tap aimed at the primary button -- so it names
the surface that already holds one. **The separation from `undone` is the whole safety argument
rather than tidiness, and row E is what makes it a claim**: three things read that state --
`removedAny`, which relabels the primary button and suppresses `commitDraft`, and
`listWithRestored`, which a DISMISS writes -- so seeding it with a carried entry would mean merely
opening the day and closing it again UN-DELETES the shift, a write to her data on a gesture that
means nothing, which is §91's rule inverted and applied one session too late. Break 3 is that
implementation and reds row D at `primary "Save changes"`; break 4 is §91's rule over-reached onto
the carried removal and reds row E at both widths, the blob coming back with `icsIgnored {}` after
a plain Close. **Three further properties are each a measurement rather than an argument**: the
restore is NEWEST-FIRST, the only order that is an exact inverse (break 5 reverses it and reds row I
alone at `[9902, 9901]` -- §90's measured transposition, re-asked on the path that survives a save,
and N=1 forces the outcome so the two-removal state is the only place it can surface); the uids
THIS save forgot are un-written, so `forgetRemovedIcsUids` returns them rather than the set being
recomputed somewhere else (break 2 reds row F at both widths with the row back and
`icsIgnored {"feed-99@nursegrid":true}` -- the half she cannot see); and a shift already on the day
is SKIPPED by `id` and by `icsUid`, because a re-sync between the removal and the undo can have put
it back and restoring it again would give one day two rows with one id, which is hard line 4
arriving through the recovery path. The buffer is **in memory, never the blob and never a storage
key** (hard line 4): a recovery that survives a reload is a second copy of her shifts, and this one
is for the minute after a mis-tap. It is replaced or cleared by the next save of the SAME day -- a
save is her saying the day is right -- and goes with `resetToDefaults`, so it cannot offer the
previous account's shift back. Display + that buffer only (Invariant 3): not one expression moved,
the extracted core **byte-identical**, and row H pins the carried line as printing no `$` and no
gross/take-home, so the wage-core-creep direction fails in this band and nowhere else (break 9
appends `· $744 gross` and reds it alone at both widths). Twenty-six assertions across two widths
and six device states, **fifteen measured breaks**, every substantive row covered, four of them
CONTROLS -- D (the carried line does not relabel the save), E (a close restores nothing), J (the
buffer names ONE day, because a build that offers the row back on whatever day she opens next can
splice a shift onto the wrong date -- break 7 drops the dateKey comparison and reds it alone) and
K (a removal she TOOK BACK inside the sheet carries nothing out and the toast says nothing about an
undo). **Row K had no break that could red it until one was written for it** (the 12-13b rule):
break 11 is the naive build -- remember every id she removed, never pruned -- which is §90's own
`removedAny` defect arriving on the handoff, and it reds K and I together. **Row G exists because
the obvious half-build is invisible to the one person watching**: the sheet seeds `list` from
`existing` once at mount, so a build that writes through `App` and leaves this component alone
restores the shift in the blob and shows her nothing (break 8 reds G alone at both widths, `ids
9902`). **Row C is §93's property re-asked in the carried case rather than assumed to survive the
move** -- the pill is at x18, w57, h44 at both widths with 228.6px (390) and 158.6px (320) of
clearance to the surviving row's `Remove` -- and break 10, §93's `order:-1` reverted, reds it at
`x315 / clear -68.4` and `x245 / clear -68.4`, the recovery control back inside the deleting column.
**The FLOOR is claimed by NO break and its reason is stated rather than left for the eval**: the
removal is §90's code and the save is §91's, and nothing in this band can move either, so its
outcome is forced by code tonight does not touch -- it is anti-vacuity for the four absence rows,
not a claim about tonight's change. **What this does NOT cover is stated rather than hidden**: on a
day emptied to zero rows the reopened sheet reads `Add shift` beside two `... removed / Undo` lines,
because `carried` deliberately does not feed `commitDraft` -- that gate is the 2026-10-15
phantom-hours fix and reaching it is a wage-adjacent edit, so the juxtaposition is left as it is;
and tapping that button, or any later save of the day, CLEARS the buffer, which is the "a save is
her saying the day is right" rule and costs her the way back with nothing on screen saying so.
**One EXISTING row family was RE-AIMED rather than weakened, and only the FULL run could say so**:
§89 rows L, N and P anchored the removal toast's END (`\.$`) and were the ONLY reds in the whole
suite (**1912/3**) once this clause was appended. The `$` was never their claim -- L buys *the
removal is named*, N *the count is right*, P *the irreversible half is named FIRST* -- and P is now
strictly STRONGER, because the anchor had been carrying its precedence clause implicitly and it is
written out. Negative-tested rather than assumed (break 12, the acknowledgement deleted outright):
all three go red, P at `✓ Shift updated.` over a day it removed a row from.
**The blind eval scored it 8 against a predicted 7 — beating the prediction — and found TWO defects
this build had created, both fixed the same night (rows M and N, breaks 13-15).** (a) The buffer was
ONE SLOT, so tidying a second day silently cancelled the first day's way back while its toast had
already promised one: measured, remove+save on day A, remove+save on day B, reopen day A and the
line is gone with the blob still short a shift. A per-diem edits two days in a sitting, which is how
the eval met it. It is keyed by day now and bounded to `UNDO_DAYS` (3) most-recently-removed-from
days, oldest dropped, because nothing prunes it on a session that never reloads; break 13 is the
single slot restored and reds row M alone. (b) **A pill restored the BATCH, not the row it names** —
the eval tapped the SECOND of two pills and watched both rows come back — so the control's label
disagreed with what it did, and she could not recover only the one she regretted without deleting
the other again. Break 14 is that build and reds rows N and I. **Fixing (b) imported §90's filed P2
and closed it on this path rather than re-filing it**: entry `at` is recorded against a SHRINKING
list, so splicing two of them at their own `at` transposes her shifts when she taps TOP-first, which
is the obvious order and the one her eye starts at. The record now carries the day's own id
sequence as SAVED and each row goes back behind every row that was ahead of it then, so the result
is identical whichever pill she taps first — row I drives BOTH orders, because a row that only
drives the lucky one proves nothing, and break 15 reds it at `top-first [9902,9901] / bottom-first
[9901,9902]`. The in-sheet §90 path still has that P2 and it stays filed. Two eval findings were
verified as PRE-EXISTING and filed rather than fixed: a hurried double tap on the pill lands on the
restored row and opens the editor (`Edit a shift`, then `✓ Shift updated.` having changed nothing —
reproduces on the deploy tip with the pre-save pill), and the toast covers 52% of the very cell it
tells her to tap at 390 (40% at 320) while handing the tap through, §88's `pointer-events:none`
doing its job.
 read "1,871" until §98 made
the control she just tapped INERT FOR A BEAT after the view moves 2026-12-26 — §96 scrolls the edited row to the top of
the scrollport and the footer grows in the same commit (79 → 147px at 390, 97 → 165px at 320, §81's offer), so 97-301px
of content comes up under the finger that asked for it and **the pixel she just tapped becomes a different, LIVE
control**. Measured on the build this replaces, both widths, on a 3-shift Sunday at a $62 base, a real `mouse.click` at
`Edit`'s own centre then the same pixel 120ms later — the baseline read BETWEEN the taps, because entering edit mode
loads the row into the draft and moves the figure by itself: at 320 the second tap landed on `BUTTON.wk-hint` and
re-priced the shift **`+$744 → +$882`**, and at 390 on a SHIFT TYPE chip, **`+$744 → +$924`**. Two of six driven cells,
and `BACKLOG.md`'s own table records a fixture whose victim is `BUTTON.hc "16h"` — a 4h overtime shift taken to 16h,
**$449 → $1,796 gross**, which is why the hazard is §96's and the magnitude is §97's (the HOURS chips are the biggest
lever on this sheet and §97 put them first). **The dose is NOT the eval's literal wish**, which was *"the pixel under my
thumb should be inert for a beat"*: a delay over the whole sheet also swallows `Cancel edit`, a control she CAN mean —
break 4 is that version and reds row D **alone** at both widths. What ships shields **ONE BOX** (the control she tapped,
read off the DOM at `pointerdown`) for **ONE WINDOW** (250ms from the moment edit mode opens). The DOOR is never what a
second tap loses — §96's `editingId == null` gate already stops both `Edit` and §72b's whole-row tap being controls the
instant edit mode opens — **but the cost is NOT zero, and this line claimed it was until the build's own blind eval
refuted it, measured**: after the scroll the box holds the `16h` HOURS chip (§97 put HOURS first) and at **390 that
chip's own centre is 1px from the `Edit` pixel**, 22px at 320, so a DELIBERATE tap on the biggest lever on this sheet was
swallowed with nothing on screen saying so, for ~59% of its width. The window is therefore the shortest that still covers
the accident rather than the most generous one — **250ms, not the 400ms that first shipped** — because the reported
gesture is a 120ms double tap and 250ms is under the time it takes to look at a screen that has just moved, re-aim and
tap: measured at both widths, a 120ms second tap is still swallowed and a 300ms one reaches the chip
(`+$652 → +$1,304`). Rows I and J hold the two ends of that trade. **The SCOPE was a measurement rather
than a guess**: the handlers sit on the sheet ROOT, not on `.sheet-scroll`, because the footer moves too — break 8 scopes
them to the scrollport and reds three rows **at 320 only**, which is exactly where the victim (`wk-hint`) lives in the
footer. **TIME-bounded, not count-bounded** (a triple tap is the same accident as a double one), so the clock is the only
release: break 3 stretches the window to 5s and reds row E **alone**. Display/input only (Invariant 3): nothing computed,
no expression moved, the extracted core **byte-identical**, and row A pins the figure as BYTE-IDENTICAL across the
shielded tap, so the wage-core-creep direction fails in this band and nowhere else. **The band's own FIXTURE was the other finding, and the eval is what found it**: with THREE rows on the day the pixel
lands on a live control in 2 of 6 cells, and with **ONE** row — a single wrong shift on a Sunday, which is literally what
`val-fix-mistake` says — it lands on `BUTTON.hc "16h"` at BOTH widths, taking an 8h charge shift to 16h; the eval swept
eight single-shift states and measured **8/8 mispriced** on the build this replaces and 0/8 after. The ask's own shape is
driven here as well as the three-row one (the 12-25b rule). Forty-seven assertions across ten
driven states, **ten measured breaks**, every substantive row covered, five of them CONTROLS — B (the shielded tap
neither dismisses the sheet nor leaves edit mode, because "the tap did nothing" and "the tap closed the sheet" are
different outcomes and only one is the fix), D (a deliberate tap on ANOTHER control in the same 120ms still registers),
E (past the window the same pixel reaches the control underneath, or this is a dead zone rather than a beat), F (the tap
that OPENS the editor is itself never swallowed) and H (in ADD mode two taps 120ms apart both register). **Row A is
vacuous on its own and the breaks are what said so**: break 7 arms the shield from the `pointerdown` itself, which
swallows the opening tap, and A stays **green** while fourteen other rows go red — so B and F carry it from the other
end, and the FLOOR, row C, is what says the pixel was dangerous in the first place. **C is red-able only by the FORBIDDEN
repair**, which is break 10: remove the scroll and nothing moves under her finger, and it reds **22 rows across §96, §97
and §98** including C at both widths — the dose §96 breaks 3 and 6 and §97 row A exist to refuse, caught here from a
third side. **TWO breaks failed ZERO rows and both are findings about my own comment, recorded in the code rather than
papered over** (the 12-10b rule, by the zero-rows door): `preventDefault` carries nothing here — break 5, which drops
`stopPropagation` and keeps it, reds six rows, while break 6, which keeps `stopPropagation` alone, reds none — so that
call is defence in depth, load-bearing only the day a link or a `<label for>` lands in this sheet; and arming the shield
after **every** tap in the sheet (break 9) costs nothing the suite can see, because no control here changes its meaning
on a rapid second tap, so the edit-open gate is **narrowness, not safety** and is deliberately claimed by no row (the
12-13b rule). Row H's title was corrected to what it HOLDS rather than the stronger thing it first claimed, since break 9
leaves it green. One row was a finding about my own fixture: H first pinned the EDIT draft's figures ($248/$992, the base
rate on a 12h row) and failed a correct build at both widths — a figure read in one mode is not a figure in the other.
**What this does NOT cover is stated rather than left for the eval**: leaving edit mode moves content too (the footer
shrinks back), so the same shape exists one gesture later at `Save changes`, and nothing was measured there — the shield
arms on edit-OPEN only; read "1,832" until §97 put the
HOURS chips FIRST 2026-12-25b — the sixth dose on one complaint and the first that reaches every state. Five earlier
ones aimed at the footer or at the order below SHIFT TYPE (§75 reorder eval 5, §78 shrink eval 3, §79 un-overlap eval 8,
the 12-22b collapse declined on a measurement, §96's scroll eval 7), and §96's own blind eval named the one dimension
nothing had tried. Measured on the build this replaces, at both widths, in BOTH modes and on a weekday AND a Sunday,
before anything was written: at 320 the four chips sat at **461-506 against a port ending at 414** on a weekday and
**345.8** on a Sunday — `drawn` **0%** with `elementFromPoint` at each centre returning `sheet` — and in EDIT mode, after
§96's 97px scroll, **527-572 at 320** and **502-547 at 390 on a Sunday**, 0% there too, which is the state §96's eval
reported and the P2 it filed. So the control a wrong value misprices the WHOLE shift by (12 against 8 is 33% off, §69's
own reasoning) had **never been drawn at the opening scroll on the 320 phone in either mode**, and at 390 it went dark on
exactly the day the ask names. After: **100% drawn and taking its own tap in all seven driven states**, with
`scrollHeight` **byte-identical** in every one (1164/1303, 1164/1327, 1214/1377, 1214/1401) and every section BELOW the
moved pair at the identical rel (BONUS 426, STARTS 562, MINIMUM PAY 653, MEAL BREAK 737 at 390), so §70's pinned BONUS
row and §75's four-chip claim are untouched. Display/order only (Invariant 3): one block moved, not one expression
changed, the extracted core **byte-identical**, and row H pins the HOURS BLOCK as printing no money — **scoped to the
block rather than to its label, which was a finding about my own row**: the first version read only the `.sec-lab` text,
so the realistic creep (a hint line under the chips, the shape OVERTIME and MINIMUM PAY both already carry) would have
passed it. **The cheaper dose was priced FIRST and refused as a measured ROW rather than as a paragraph** (break 2):
moving OVERTIME below HOURS is worth exactly 84px at both widths, so it closes BOTH 390 states, leaves 320/weekday/add at
**82%** — tappable, because the centre lands inside the port, but not readable — and leaves the other three 320 states at
**0%**; only reordering against SHIFT TYPE buys more, 272px at 390 and 304.5px at 320. **The trade is stated PER STATE,
because a blanket claim is the over-claim §96's eval caught one night earlier and the first draft of this very comment
made it again**: at 390 the move costs SHIFT TYPE **nothing** (all six chips 100% before and after, all four states), at
320 it costs the LAST row — Holiday and Bonus incentive, the two rarest types — and in ONE state, a Sunday in edit mode,
it costs the everyday pair as well. **That state is exactly the one the footer covers, which is the pairing rows D and E
assert from each end**: `elementFromPoint` at those chips' centres returns **`wk-hint`**, the one-tap weekend offer
painted where they would be (§77, §80, §81, §84), and when that offer retires the footer shrinks **222.3 → 154px** and
all four everyday types come back to **100%**. So the cost and its cover are anti-correlated by construction rather than
by luck — and that is a reason §69 and §75 could not have used, because the footer offer did not exist yet. **One
EXISTING row was RE-AIMED rather than weakened, and the FULL run is what said so** (a narrowed run on §97 could not):
§75 row B asserted `SHIFT TYPE < HOURS` while buying *"the two sections she touches on almost no shift sit BELOW the
universal ones"*, and it was the **only** pre-existing red in the whole suite (1830/1). SHIFT TYPE and HOURS are BOTH
universal, so their order relative to each other was never that row's claim; it now reads "both of the universal pair
above BONUS", which still fails if either drops below the rare sections, and §97 row C owns the pair's internal order in
seven states — the claim moved rather than vanishing, which is the test for a re-aim. Break 4 reds that row too, which is
the pairing from the other end. **TWO of the rows were findings about my own ASSERTIONS rather than about the app.**
(a) The EDIT states first seeded ONE row, and break 1 then left row A **green** at 390/sun/edit — one row is ~54px
shorter than two, so the chips cleared the port with no help at all; the fixture is §96's two-row shape now (a mis-coded
synced shift beside a hand-typed one), which is what the ask is reported from, and a fixture 54px kinder than the
reported state cannot measure it. (b) Row E's two `every` clauses passed **vacuously** under break 7, because
`[].every()` is `true` — §73's own trap met again in a row of mine — so both carry a length guard. **Seven measured
breaks**, every row covered: the revert (15 red, with the four hits this band was written off), the cheaper dose (12),
drawn-labelled-and-INERT (9, §82 break 2's shape: 100% drawn, the hit resolving to the parent `.hrs`, the real tap moving
nothing), the OVER-REACH of pushing SHIFT TYPE below BONUS too (15, row D in six states), HOURS hoisted above the day's
ROWS — "put it first, first" — (7, edit states only, where the hit is **`scrim`** because §96's scroll takes the chips
clean off the top of the sheet; the add states are green because with no rows the two placements are identical, which is
why that row is stated per mode), the money line under the chips (3, row H named) and the chips deleted outright (17,
the FLOOR in all seven states). **The CEILING is stated rather than hidden, and its own blind eval is what found it — a row COUNT,
which is §96's Sunday lesson arriving through a new door.** Driven at 1/2/3/4 shifts on the day, both
widths, weekday and weekend: at **390 there is no ceiling within four shifts** (100% drawn in all
eight states, 44.9px of slack at the worst), at 320 on a weekday it holds to three (56.5px) and the
fourth clips to 66% while still taking its own tap, and at **320 on a weekend day it holds to TWO** —
132.3px of slack at one row, **36.3px** at two, and at three the chip reads 360.5-405.5 against a port
ending at 345.8, **0% drawn with `wk-hint` at its centre**. So §97 seeds TWO rows, the shape the ask is
reported from, and a third shift on one weekend day at 320 still costs a flick; what is left there is
the footer's own 222.3px of a 568px screen (39%), the item four doses have failed on, so by the 12-14
rule it is named and not dosed again. **One finding is a hazard §96 created, whose MAGNITUDE §97 made
worse, and it is FILED rather than dosed** (`BACKLOG.md` → P2, `ideas.md` at 6.7): the scroll pulls
97-301px of content up under the finger that asked for it, so a real 120ms double tap at `Edit`'s own
pixel lands on a live control. **Verified against the deploy tip rather than assumed** — the SAME
three of six cells move on both builds, so the hazard is the scroll's — and only the victim changed:
at 320 on the second row it was `SPAN "Night"` worth a **$9** error and is now `BUTTON.hc "16h"`,
taking a 4h overtime shift to 16h, **$449 → $1,796 gross**. The first version of that probe reported
all six cells moving and was wrong: entering edit mode loads the row into the draft and moves the
figure by itself, so the baseline has to be read BETWEEN the taps. P2 and not P1 because the changed
value is visible — the chip lights, the figure moves, the row shows it — and `Save changes` is a
third, deliberate tap. **It also closed a filed P2 by its own name**: that entry's last sentence proposed "HOURS
above SHIFT TYPE in the edit form" as the real dimension, and at 390/Sunday/edit the chip now reads 230.1-275.1 against a
port ending at 476 with its centre resolving to `hc`, so the phantom pixel is the chip and a blind muscle-memory tap sets
hours instead of re-pricing the shift **$284 the wrong way**; read "1,799" until §96 made the tap
that opens the editor MOVE THE VIEW 2026-12-25 — §72b made the whole row a target and §89 made every pixel of `Edit`
safe, and NEITHER moved anything: measured at both widths before anything was written, on a day holding one synced
`7:00 PM · Night ×12h` plus a hand-typed row, `scrollTop` was **0 before AND after** the tap in all four states, so the
heading changed, the row grew a border and a primary button 1,200px down relabelled itself — and the control she came
to change stayed off screen. The HOURS chips sat **92px past the port at 390** (575.1-620.1 against a port ending at
528), **210px at 320** (624-669 against 414), and 122px / 262px with a differential renamed to 44 characters, every one
with `elementFromPoint` at the chip's centre returning `sheet` or nothing at all. §95's blind eval named the failure
mode rather than the geometry — *"my first instinct was that the button hadn't worked"* — and it is a **NEW dimension**
on the complaint four doses have failed (§75 reorder eval 5, §78 shrink eval 3, §79 un-overlap eval 8, and the
2026-12-22b collapse declined on a measurement): those made the chips VISIBLE at the opening scroll, this moves the
scroll instead. **The target is the ROW and that is the whole decision, priced rather than assumed.** §72b declined an
auto-scroll for the ADD draft because it *"would move the view off the row she just tapped"*, which is right about
landing ON a control and does not describe this: the row's top at the port's content top is provably the position that
shows the MOST form while keeping the row visible, since anything further hides it. The alternative was driven —
landing on the chips needs 210px at 320, which puts the edited row at **-53.5**, off screen, leaving nothing anywhere
naming WHICH of the day's two shifts the form is about on exactly the day this is reported from (a mis-coded synced
shift beside a hand-typed one), which is hard line 4's shape; break 5 is that implementation and reds row C in all four
states at **-319.9 / -384.5 / -436.5 / -394.9**. **DERIVED, never a constant** (the 12-24b rule): the offset is read off
the two boxes when it runs, so it is right from any starting scroll, transform-invariant while the sheet is still
animating up, and a build that cannot find either box keeps exactly today's behaviour — and row D is what makes that a
claim, because the scroll is **97px at every width** and a constant tuned to row 0 passes rows A, B and C in all four
states (break 6 is that constant and reds D **alone**, 42/1, where editing the SECOND row needs 151px). **The ceiling is
stated rather than hidden, and the first version of this sentence OVER-CLAIMED it — its own blind eval is what caught
that, by driving the ask's literal day**: the payoff is **WEEKDAY-ONLY**. On a weekend day the editor's footer also
carries §81's offer, 136 → **188px** at 390 and 154 → **222px** at 320, so the readable window shrinks with it and the
chips land **26-71px past the port at 390** (502.1-547.1 against a port ending at 476) and **205px at 320** — 1 flick at
390 and **3 at 320**, verified here rather than relayed and byte-identical to the eval's own figures. So what holds in
all SIX driven states is that the view moves 97px and the row lands at the content top; the chips reach the port only
at 390 on a non-weekend day, which is why row B states that clause PER STATE rather than as a blanket claim, and why
the Sunday states are driven at all. The rest is the footer/height item in `docs/nightly/ideas.md`, the one four doses
have already failed on. **One finding is a measured regression this dose created and it is FILED rather than dosed**
(`BACKLOG.md` → P2): at 390 on a weekend day the clipped `8h` chip's phantom centre resolves to `BUTTON.wk-hint` where
the build WITHOUT the scroll resolves it to `btn btn-primary`, so a BLIND muscle-memory tap re-prices the shift
(`night` → `weekend-eve`, hours still 12, hero $1,059 → **$1,119**, **$284 the wrong way**) where before it would have
SAVED — P2 and not P1 because the port clips, so nothing of the chip is painted there and the footer she can see is what
takes the tap. Display only (Invariant 3):
one effect assigning `scrollTop`, one render condition, no expression moved, the extracted core **byte-identical**, and
there is deliberately **no row** pinning the figure, because scrolling a container cannot change `scrollHeight` or
re-price a card and such a row would be forced by construction (the 12-13 rule, applied rather than re-learned).
**The dose created a hazard of its own and it was fixed in the same PR, which is §90's story arriving in the fix for a
different complaint**: a scroll pulls 97px of content up under the finger that asked for it, so a real `mouse.click` at
the EXACT pixel that opened the editor landed on `edit-link` — the **NEXT row's** — in three of the four states, taking
`editingIdx` 0 → 1, so an impatient double tap silently moved the form onto the other shift on that day with the
heading unchanged and `Editing below` quietly relocated. **Verified against the build WITHOUT the scroll rather than
assumed**: there the same pixel returns `row-item`, `SPAN` and `B`, inert in all four states, so it was NEW. Nothing
destructive was reachable (no `danger-link` anywhere in the sweep, the day still held both rows, zero undo lines), but
correcting the WRONG shift is hard line 4's shape. The fix is **§72b's own gate applied to the other door** —
`editingId == null` in place of `s.id !== editingId`, so while a row is being corrected NO row offers `Edit` and both
doors are shut, which removes an asymmetry rather than inventing a rule; switching rows costs the `Cancel edit` already
sitting in the sheet. Row I is the vacuity floor that pays for it, because "no row offers Edit" is otherwise free to
satisfy by never offering it (§87 break 5's door). **TWO of the rows were findings about my own ASSERTIONS rather than
about the app.** (a) Row B first pinned the chips' rise at the scroll distance and went **red in three of four states on
a correct build**, because entering edit mode also GROWS the row she tapped (`Editing below` joins its wrap line: 45 →
45 at 390, 45 → 69 at 320, 45 → 104 / 121 renamed), so everything below moves DOWN by that growth while the scroll moves
it UP and the real rise is `scrolled − growth` (97/73/90/73). Both terms are read now, so the equality is exact in every
state rather than approximate in one. (b) Row H's first title said only *"that pixel is safe"* while its measurement
also held the gate, and break 7 reds it at 390 on `edit buttons on screen=1` where the pixel itself is fine — so it is
named for both halves (the 12-23 lesson, in the direction where the title UNDERSTATES the claim). Thirty-three
assertions across six driven states, **eight measured breaks**, every row covered, three of them CONTROLS. **Break 2 is a finding about the fix's
own comment**: deleting the `editingId == null` gate in the effect fails **ZERO** rows, because no row carries
`data-shift-id="null"` and the selector returns nothing, so that gate is defence in depth and the SELECTOR is what
terminates it (§84 break 5's shape, by the zero-rows door) — the edit that really reaches row E is the SYMMETRIC one, an
`else` putting the view back at 0, which reds that CONTROL alone. And a break that failed zero rows was **my own stale
copy**: the break tree's `tests/` predated rows H and I, caught only because every break run prints its tally.
**One EXISTING row was RE-AIMED rather than weakened, and it was the full run that said so** (a narrowed run on §96
could not): §81 row F drove the stale weekend ✓ through the row-to-row `Edit` it called *"the one switch section 72
leaves open mid-edit"*, which is precisely the switch this gate shuts, so it failed on a correct build — 1823/1. The
jump now goes through `Cancel edit`, and **which guard holds the property changed, measured rather than reasoned
about, because the first answer written into the comment was wrong in BOTH directions**: on the old route only
`startEdit`'s `setWkTaken(null)` stood between her and a ✓ about a row she never touched, while on this one the jump
passes `resetDraft` as well and EITHER reset alone suffices — removing `resetDraft`'s leaves the row green (50/0) and
so does removing `startEdit`'s (50/0), so the break is the COMBINED edit (49/1), which is §84 break 5's shape arriving
in a row that had just been re-aimed. Both resets are kept as defence in depth for each other, and `startEdit`'s is
load-bearing again the day anything opens a door into edit mode that does not pass through `resetDraft`; read "1,762" until §95 made the undo
line hold the slot the removed row ACTUALLY left 2026-12-24b — §90 put the way back *in the slot it
left*, and the arithmetic that made that true was written into the CSS as a constant: `40 + 14 is
exactly .row-item's 45 + 9`. That is exact for a row fitting ONE line and false for every other, and
§94's own blind eval priced the gap — a measured **double removal**, verified on the deploy tip
before anything was written here. Re-driven at both widths on a day holding one synced
`7:00 PM · Night ×12h` plus a hand-typed row: at 320 with a **44-character** differential name the
removed row is **138px** and the line replacing it **40px**, so the survivor's `Remove` slid UP
**85px** and `elementFromPoint` 6px below the pixel that removed the row already returned
`BUTTON.danger-link` — a real 120ms double tap with 6px of drift then removed **BOTH** shifts
(`rows=0, undoRows=2`), and `Save changes` persists `shifts:{}` with both feed uids in `icsIgnored`.
**Name length was filed as the trigger and is not the floor of it**: at 320 a **Saturday on the
app's OWN defaults** wraps the row to 69px (the `pays more` tag §85 ships) and every survivor rose
**24px** with nothing renamed, which no fixture in §90–§94 covered. It is also **not monotone** —
at 51 characters the same gesture came back safe — so a dose tuned to one fixture would have been a
fixture rather than a fix. **The dose is DERIVED, not guessed**: `remove` reads the row's own outer
slot off the DOM while it is still on screen (height + its margin) and hands it to the line as an
inline `min-height`, less `.undo-row`'s own 14px; the CSS constant stays as the FLOOR, so
`max(40, …)` can only ever GROW the line and a build that cannot find the row keeps exactly today's
behaviour. Display only (Invariant 3): not one expression moved, the extracted core
**byte-identical**, and nothing in this band prints a figure. **The cost is whitespace in exactly
the state that was broken** — a 138px row becomes a 133px line holding one sentence and a pill —
and what it is NOT is height: row E pins the scroll content as **byte-identical** across a removal
in all five states (1353, 1422, 1303, 1355, 1401), which is the claim the 40px could only make
about one-line rows. The both-removed state shrinks 5px, which is pre-existing arithmetic: a scroll
container drops its last child's bottom margin, and `.undo-row`'s is 14 where `.row-item`'s is 9.
Thirty-seven assertions across five states, **six measured breaks**, every row covered, three of
them CONTROLS — E (the column, because a line that is merely TALLER passes the headline at the
scroll content's expense), F (a real tap still puts the row back, and the column with it) and G
(the pill is still §94's 57x44 at §93's fixed left x, because a taller box is cheap to buy by
moving the control inside it). **Break 5 is the one that earns G**: the plausible tidy for a tall
box, `display:block`, reds it **alone** in all five states and the figure is why — the pill lands
at x199.3, and at 320/wrapped **x237.3**, inside the destructive column that begins at 233.6, which
is §93's hazard restored by a tidy to §95's own box. Break 4 — the row's own 9px margin subtracted
instead of the line's 14 — reds 16 rows in all five states on a **5px** error, which is what makes
the equality exact rather than approximate; break 3 is the plausible CONSTANT tuned to one fixture
(109px) and is green in that one state and red in the other four, named by row H. Rows B and C are
the gesture and its region from two sides, and their relationship is the 12-23 rule: the double tap
only empties the day at 320/wrapped, while the SWEEP down from the tap pixel catches `danger-link`
at 390/wrapped too, where the drift would have to be 14px. **Three rows in §92, §93 and §94 were
RE-BASED rather than deleted**, each of which pinned `row === 40` in all four states while claiming
its own dose cost no height: they compare the line's outer slot to the removed row's now, read from
the DOM at both ends, which is stricter than a literal that was right in two of four states. What
that costs is recorded where it happened — §93's break 2 (`flex-wrap:wrap` restored) no longer reds
its height row in the wrapped states, because a 56px content inside a 92px box genuinely costs no
height, and it still reds that section's x-position rows; read "1,740" until §94 made the way back a
real TARGET 2026-12-24 — §92 gave the recovery control a boundary and its own blind eval took the
dose straight back: at 11px of side padding the pill is 57 wide and its CENTRE landed at x **236**,
inside the surviving row's `Remove` column, which begins at **233.6** at 320, and a real tap 12px
below the RECOVERY control **emptied the day** — so the padding was cut 11px → 5px, buying a centre
at 230 and a **44.9x44** target, over the 44px floor by **0.9px**, where every other control in this
sheet has room to spare. **That constraint died the next night and nothing had read the body**: §93
put the pill FIRST on screen, x18-63 against the same 233.6, so the clearance is carried by the
ORDER, and §93's own break 8 — reverting this very dose — failed **ZERO** rows. One declaration puts
it back, **57x44 in all four states**. **The dose is legal because of a property it does not itself
contain, and break 3 is that pairing from the other end**: 11px with `order:-1` dropped reds **33
rows** across §92, §93 and §94, row D among them at `clear=-40.4` with `danger-link` at every point
12-20px below the pill's centre — §92's measured hazard restored exactly, which is why the comment
that called 5px "a measured constraint" was rewritten rather than deleted. **The cost §93 recorded
as the reason to defer this is DISPROVED rather than accepted**, measured in all four states before
and after: 12px off the sentence's column moves nothing — the row is 40px and the scroll content
**byte-identical** (1388 / 1421 / 1303 / 1336), the sentence one line by default and two when a
differential is renamed. **The CEILING is measured instead of guessed, and row C holds it as a
BUDGET rather than as a reading**: the sentence's column is what pays, so at 28px of padding (a 91px
pill) the 320 wrapped sentence takes a THIRD line, the row grows 40 → 48px and the scroll content
1421 → 1429 — which slides every surviving row, the hazard §90's own blind eval measured — so **24px
is the last free step**, and row C carries a floor on the sentence's own width so a future "make the
target bigger" edit fails a row rather than quietly costing her the announcement. Display only
(Invariant 3): one declaration, no expression moved, the extracted core **byte-identical**, and §90
row B already pins this line as carrying no `$`. Twenty-two assertions, **six measured breaks**,
every row covered, three of them CONTROLS — D (the wider pill is still out of the deleting column,
swept below its centre AND below its right portion, because a width is exactly how §92 re-created
§89's seam), E (a real tap still puts the row back) and the FLOOR half of A (drawn, every interior
pixel its own, and taking its own tap — §87 break 5's vacuity door). **Break 1 is the one that earns
the night**: the revert reds A at all four states and **nothing in §92 or §93**, which is §93 break
8's measurement from the other end and the reason this was a one-declaration night rather than a
re-argument. **What it does NOT close is the item it was measured against**, and that measurement is
the night's other output: the pool's top-VALUE item is the 276x40 undo line of which only the pill
does anything, and the naive dose — a live sentence — **reds §93 row G in all four states**, because
the pixel her finger is on when the row goes (`Remove`'s own centre, 262,179 at 320 and 332,187 at
390) is inside `.undo-t`'s box in every state, so a 120ms double tap on `Remove` would RESTORE the
shift she just deleted. The obvious scoping (`flex:0 1 auto`, shrinking the box to its glyphs) dodges
that pixel on today's fixture and depends on how she named her differential, so it is filed with its
figures rather than attempted; read "1,704" until §93 put the way back in ONE
place and out of the deleting column 2026-12-23b — §90 gave a removed shift an `Undo`, §91 made
both back-out gestures safe and §92 made it LOOK like a control, and all three left it FOLLOWING
the sentence, so the one control in this app that exists to repair a mistake sat at an x that moves
with her own data. Measured at both widths before anything was written, on a day holding one synced
`7:00 PM · Night ×12h` plus a hand-typed row: pill **x207.3-252.2** on a default row and **x18-63**
when a 28-character differential name wraps the line, at 320 **and** 390 — a **189px** jump decided
by whether she has renamed a differential. **The first of the three faults is a SAFETY one, and it
is the half §92's own dose could not reach.** That build trimmed the pill's side padding 11 → 5px
to pull its CENTRE out of the surviving row's `Remove` column (x 236 → 230 against a column
beginning at **233.6** at 320) and bought the centre 3.6px of clearance and **nothing for the right
portion**: `xCross` **18.6px**, and `elementFromPoint` 12px below x=246.2 returned **`danger-link`**
on the shipped build, so a thumb landing right-of-centre and low on the RECOVERY control was in the
band that belongs to the destructive one. §92's own row swept straight down from the pill's
**centre** and therefore reported `edit-link` and passed — the 12-23 rule (a sample is only as good
as the REGION it comes from) arriving one night later in the row that rule was written for. The
third fault is §92's measured and filed residue: the pill's opaque fill overlaps the sentence by
**6px vertically and 41px horizontally** when the line wraps, clipping its descenders.
**One dose closes all three, and it is the variant §92 declined on a stated reason — which was
right about DOM order and is not what this does.** The pill goes FIRST on screen at a fixed left x
(`order:-1`), the row stops WRAPPING, and the sentence becomes a column beside it (`flex:1 1 auto`)
rather than a second flex line under it. §92 refused this because the row is `role="status"` and a
screen reader would then hear the offer before hearing what happened (§91 row S, inverted) — but
`order` is a paint-order property: the span is still the row's first child, the button still its
last, and `kids`, `compareDocumentPosition` and `innerText` are **byte-identical** to the build
before (`7:00 PM · Night ×12h removed Undo`). Row E is what holds that, and **break 3 is the
plausible implementation** — the button moved in the JSX with no `order`, which is visually
identical — and it reds **row E alone**, at all four states. Two flex items cannot overlap, so the
descender clipping goes structurally rather than by a margin (`hOver` 41 → **-4** in both wrapped
states). Display only (Invariant 3): three declarations, not one expression moved, the extracted
core **byte-identical**, and §90 row B already pins this line as carrying no `$`.
**The one number it costs is paid BACK rather than spent, and the row that prices it is a
CONTROL.** The 320 wrapped row goes **56px → 40px**, because the pill has left its own flex line —
so in that one state the survivors rise 16px, which is §90's own hazard direction (a neighbour
retiring and sliding a control under her thumb). Driven rather than argued, on both builds and in
all four states: a real second tap at **the exact pixel that removed the row** lands on `undo-t`,
`DIV`, `undo-t` and `undo-row` and **never on a control**, because `.row-acts`' upward bleed is
already inside the 44px box `getBoundingClientRect` returns. The single-line slot-hold is
untouched — the survivor's `Remove` is **byte-identical before and after** at y211-255 (320) and
y218.6-262.6 (390), so §90/§91 rows Q and Q2 stay green — and the wrapped slot was never held, an
over-claim CLAUDE.md already records being corrected on 12-22b. **Rows C and I are the two halves
of the safety claim, because a fixed x is only safe if what is AT that x is safe**: C sweeps the
band below the pill's own right edge and then takes the real gesture, and I drives the harder
arrangement — the undo line BETWEEN two surviving rows, so the pill has a card above it as well as
below — requiring every point 2..20px above and below it to be `.row-item`, the tap that opens the
EDITOR. That is §89's ruling ("let the recoverable one win") re-asked in the new position rather
than assumed to survive the move; break 1 reds it with `above ["DIV","DIV","danger-link",…]`.
Thirty-six assertions, **nine measured breaks**, every substantive row covered, four of them
CONTROLS. Break 1 (`order:-1` deleted) reds **25 rows** across §90, §92 and §93 and is the sharpest
of them: with the wrap gone too the pill lands at **x257-302**, `xCross` **34px**, deeper into the
destructive column than the build this replaced. **Break 2 is the negative test for a figure this
build CHANGED** — §92 row D's expected height was `320/wrapped ? 56 : 40` and is now 40 in all four
states, kept as an equality so either direction fails, and restoring `flex-wrap:wrap` reds it at
`row 56 (want 40)` together with §93's own wrapped rows.
**§92's surround region was re-derived rather than left to luck.** Its clip is the strip to the
RIGHT of the pill, and that strip was the sheet "and nothing else" only while the pill was last on
its flex line; it is now the whole text column (**231x39** at 320, 301x39 at 390, up from 42x40)
with the sentence's glyphs in it. The MODE still reads the identical **rgb(218,218,214)** and the
border the identical **4.03:1**, measured on both builds — and `sheetShare` is REPORTED beside it — **not
asserted, and that is a correction CI made to this row on the night it was written**: a `>= 0.5`
threshold on it read 72% locally and **35%** on the runner, same colour and the same 4:1 border,
because antialiasing spreads the ground across more near-identical shades there. A verdict that is
a coin flip on the renderer is not a guard (the 12-14b rule, broken by the clause added to enforce
it, and caught only because CI runs the full suite). What refuses a glyph-dominated region is the
`sheetL > 0.5` clause that was already there — the sentence's ink is dark — so the figure stays as
diagnostics. Break 1 reds that row at `surround -8x39`, the floor catching a region that no longer
exists.
**The blind eval scored that build 6 against a predicted 7, and it was right in a way worth
keeping: every clause of the bet held and the bet was about the wrong thing.** It confirmed the
pill at x18/w45/h44 in **eight** configurations (both widths, 1/2/3-line sentences, top/middle/
bottom row), nowhere near the `Remove` column, with a 120ms double tap on `Remove` now landing on
`SPAN.undo-t` or an inert `DIV` and the blob still holding both shifts — and then called it *"a
safety refinement on a repair path she touches occasionally, not on the 'is this pickup worth it'
question she actually opens the app for"*. That is the fourth eval in six nights to spend its wish
on ranking what a pickup pays, which is Invariant 3's dedicated session.
**Its substantive finding is about §90's restore ORDER rather than about this dose, and it
disproved a sentence this file carried** — see §90's row H above: undoing two removals with the TOP
pill first writes `[9102, 9101]` and it survives a reopen. Filed as P2 with its measurement rather
than patched at the end of a run. Three further findings were verified and filed in
`docs/nightly/ideas.md` rather than fixed: the undo line is **276x40 of which only ~45x44 does
anything** (a real click at the sentence's centre returns `SPAN.undo-t` and does nothing — §72b's
complaint on the one control that repairs a mistake, and the new pool item at 7.5), a hurried
double tap on the pill lands tap 2 on the RESTORED row's colour dot and flips the sheet into
`Edit a shift`, and nothing in the undo line aligns with the cards (pill at x18, sentence at x67,
against cards at x22 and their label near x55); read "1,671" until §92 made the way back LOOK like
a way back 2026-12-23 — §90 gave a removed shift an `Undo` in the slot it left and §91 made both
back-out gestures safe, and the blind eval of §91 named what neither touched: **the recovery
control did not read as a control.** Measured at both widths before anything was written, on a day
holding one synced `7:00 PM · Night ×12h` plus a hand-typed row: `.undo-link` was `12.5px/700`
with `text-decoration:none`, `background:rgba(0,0,0,0)`, `border:0px none` and `border-radius:0`,
so against the 13px sentence it sits in the only difference was weight and hue — and the row's own
innerText is continuous prose, `7:00 PM · Night ×12h removed Undo`, so the word reads as the last
word of the sentence rather than as the way out of it. **Every other control in this sheet carries
a boundary** (`.btn-primary` a filled pill, `.btn-ghost` a 1px outline, `.sheet button.opt` an
underline); `Edit` and `Remove` are bare too and get away with it because they sit in a white
card's right-hand column — the positional affordance this line refuses on purpose, since a
recovery control in the destructive column is §89's seam one line up. It is **not** a contrast
problem (6.7:1 measured), which is why the dose is a boundary and not an ink.
**The BORDER is the load-bearing half and the fill is not, measured rather than assumed**:
`--sage-soft` is **1.2:1** against the sheet's real composited ground, which is a tint and not an
edge, while `--sage` is **4.03:1** against the 3:1 floor WCAG 1.4.11 sets for a control's
boundary, and the ink is **8.14:1** on the fill it now sits on. **ZERO height cost in all four
states, measured not claimed**: the padding is retuned rather than added to (12.5 + 16 of line +
3 of border is the same 44) and the vertical margin stays -14, so the LAYOUT box stays 16px —
row 40/40/56/40 and the sheet's scroll content 1353/1303/1402/1336 at 320/390 and with a wrapped
differential name, **byte-identical** to the build before, so the 2px bleed each side is unchanged,
the 14px margin still leaves the 12px of real separation §80 settled on, and the row still HOLDS
THE ROW'S WHOLE SLOT (§90/§91 rows Q and Q2), so no surviving row moves by a pixel. Display only
(Invariant 3): one CSS declaration, no expression moved, the extracted core **byte-identical**,
and §90 row B already pins the line as carrying no `$`. Twenty-nine assertions, **eight measured
breaks**, every substantive row covered, two of them CONTROLS — F (the pill's box never reaches a
surviving `Remove`, because a boundary is cheap to buy by growing the control until it overlaps
the destructive one) and G (a real tap still puts the row back, because it is cheap to buy by
breaking the gesture the control exists to carry).
**What this does NOT fix is the x-jump, and both doses for it are now refused on MEASUREMENTS
rather than on taste**: the pill is at x 207.3-264.2 on a default row and x 18-75 when a
28-character differential name wraps the line, at both widths. A right edge is §89's seam
re-created in the destructive column; a line of its own grows the undo row's slot 40 → 56px and
slides every surviving row down, which is the hazard §90's own blind eval measured. The one
zero-cost variant left — the control FIRST in the row, at a fixed left x — is declined for a
stated reason: the row is `role="status"`, so a screen reader would hear the offer to undo before
hearing what happened, inverting §91 row S.
**THREE of the rows were findings about my own ASSERTIONS rather than about the app, and all three
are one family: a sample is only as good as the REGION it comes from.** (a) Row F's first draft
swept from the pill's top to `Remove`'s **bottom**, so the band contained `Remove` itself and it
reported `danger=true` about a build whose two boxes are 12.5px apart — §89's gap row's mistake
exactly, a sweep whose endpoint is the thing it asks about. (b) The surround clip was the
sentence's own box, and in the WRAPPED state the pill sits on a second flex line **inside** that
box's vertical extent, so the boundary was measured against its own fill (`fill 1:1`, `border
4.85:1`); it is derived from where the pill actually is now. (c) Both grounds took the clip's
LIGHTEST pixel, and **break 3 failed ZERO rows twice because of it** — at `border-radius:999px`
the corner radius is 22px, so no practical inset clears the corners and 122 of 14,382 pixels were
sheet, which is exactly what a maximum picks; both grounds are the region's **MODE** now, which is
stricter as well as right (4.03:1 against rgb(218,218,214) where the maximum said 4.48 against
rgb(230,229,225)). **That third one also repaired §90's own row L**, which this build had silently
degraded: it took the lightest pixel of the WHOLE row as the ground for BOTH inks, which was exact
while the control was bare text on the sheet, and the `--sage-soft` fill (L 0.851) is lighter than
the sheet (L 0.785) — so the sentence's ink began being measured against a ground it does not sit
on, and flatteringly. Each ink is now sampled over the box it is actually drawn in, and break 3
reds row L as well as row C.
**The blind eval scored that build 8 against a predicted 7 — beating the prediction — and then
measured what the boundary COST at 320, which shipped the same night as row H.** A bounded pill is
8px wider than the bare word, and that moved its CENTRE from x 228 to x **236**, past the surviving
row's `Remove` column, which begins at **233.6**. The band 12px below the pill belongs to that
row's own 14px upward bleed on either build; what the width changed was **which control it belongs
to**. Verified against the previous build rather than argued — on the deploy tip a real click 12px
below the recovery control returned `edit-link` and opened the editor; on this one it returned
`danger-link` and **emptied the day** (`rows: []`, two pending undo lines). Recoverable twice over
(each removal's own `Undo`, and §91's restore-on-close) and announced, but it is a step toward loss
that did not exist that morning. The dose is the side padding, **11px → 5px**: the pill is 44.9
wide, still over the 44px target floor, its centre is 230 and clears that column by **3.6px**, and
the overshoot opens the editor again. The two doses that would clear it OUTRIGHT are refused on
measurements: trimming `Remove`'s upward bleed takes the destructive control under 44px (§87 row D,
§89 row E), and more space below the pill breaks the slot-hold §90/§91 rows Q and Q2 pin. The
pill's RIGHT portion still overlaps that column, so the x-jump item in `docs/nightly/ideas.md` is
now a **safety** item rather than a muscle-memory one. Break 9 is this build's own first version
and reds row H at 320 alone — plus row B, whose surround floor sees the wider pill leave 29px of
sheet where 30 is the floor.
**And CI falsified a row of mine, which is the one direction a local run cannot see.** The
surround clip's second derivation was the strip from the sentence's top down to the pill's top:
9px here, thinner on the runner, and an 8px floor over a 16px line of text is mostly GLYPH, so its
mode came back **rgb(86,82,72)** — the sentence's own ink — and the row reported `border 1.38:1`
at 390/wrapped against a build whose border is 4.03:1. That is the 2026-12-14b rule arriving in one
of my own rows. The surround is now the empty strip to the **right** of the pill inside the row's
box: the pill is last on its flex line in every state and `.undo-row` paints no background, so it
is sheet and nothing else — **41x39 at its smallest, identical at both widths and in both wrap
states** — with a 30x25 floor on it, because a region that silently shrinks samples glyph and hands
back a ratio for the wrong reason. One further finding was verified and filed rather than fixed:
when a long differential name wraps the line the pill's opaque fill overlaps the sentence by
**6.00px vertically and 52.95px horizontally** at both widths, clipping its descenders — invisible
while the control was transparent text, and structural, since the 44px box is centred on a 16px
flex line inside a 40px row; read "1,656" until §91 stopped the X and the scrim
committing a removal 2026-12-22b — §90 gave a removal a way back **while the sheet is open**, and
its blind eval's own stated wish is the other half: the undo line TEACHES that a removal here is
recoverable, and then the gesture an impatient one-handed nurse uses to back out is the one that
commits it. Measured at BOTH widths and for BOTH gestures before anything was written, on a day
holding one synced `7:00 PM · Night ×12h`: mid-sheet the blob still held the row with
`icsIgnored:{}`, the undo line was on screen and the primary button read `Save changes` — then the
X **and** a scrim tap each wrote `shifts:{}` **and the feed's uid into `icsIgnored`**, so NurseGrid
stops tracking that shift for good (the loss §66 exists to mitigate), under a toast reading
`✓ Shift removed.` with **ZERO buttons** and nothing anywhere matching /undo|restore/. So the one
IRREVERSIBLE action on this sheet was reachable by the one gesture that reads as backing out, and
**the old behaviour's only recorded reason was its own age** — `dismiss` persists a dirty sheet,
"and has been since this sheet shipped" — which is the 12-16 rule for the sixth night running.
The fix is **§72's ruling applied rather than re-derived**: a pending EDIT has been discarded here
since that build, for two reasons that both now hold for a removal — the cancel is sitting right
there in the sheet (`Cancel edit` then, `Undo` now), and ADD mode discards its draft, so committing
only this one is an asymmetry nobody can predict. The costs are not symmetric either: a dropped
removal is one re-tap on a control that is on screen at scroll 0 (§82), where a committed one
deletes a saved shift and suppresses its uid with no tap that said so. The rule is now stateable —
**a close banks what she ADDED (rows, day events, the note) and drops what she CHANGED** — and
rows E and F are what hold the first half. **Never silent in EITHER direction**, which is the half
that keeps this from being a new way to be wrong: without an acknowledgement she has watched a row
vanish and closed the sheet, so silence would let her believe she deleted a shift that is still
being priced. The toast reads `Nothing removed — "Save changes" is what removes it.`, `info` rather
than `success` because nothing was accomplished, and the control is **quoted from `primaryLabel`**,
the binding the button itself now reads — one binding, two readers (§85's rule), so a future label
change cannot leave the sentence naming a control that no longer exists. Width-INDEPENDENT,
measured identical at 320 and 390, so the two gesture rows sweep both widths and the controls run
once. Display/flow only (Invariant 3): not one expression moved and the extracted core is
**byte-identical**. Fifteen assertions, **ten measured breaks**, every substantive row covered,
four of them CONTROLS — D (the primary button still removes, uid and all), E (a clean close is
silent and changes nothing), F (a close still banks the row she added and the note she typed) and
G (a removal she TOOK BACK closes silently). **Break 8 is the one worth keeping**: the plausible
over-reach — the primary button restoring too — reds CONTROL D **and both of §90's own controls**,
because nothing in the app would ever remove a shift again. **§89's row M is INVERTED, not
deleted**, which is what §72's build did to its own row when its blind eval overturned the same
decision for a pending EDIT: that row is what pinned the old behaviour, it was the single failure
in the first full run of this build, and break 1 reds it alongside the eight gesture rows — its
seed is two HAND-TYPED rows with no `icsUid`, which §91's synced fixture does not cover, so the two
bands check the property from different sides.
**Two of the rows were findings rather than the app's.** (a) Row H is a finding about my OWN fix
that no single-removal row could see: the first draft spliced the rows back **oldest-first** and
wrote her two shifts as **`[9102, 9101]`**, silently transposed, because removing the top row twice
records `at:0` against two *different* lists — only reverse-chronological order is an exact
inverse. Break 2 is that draft and reds H **alone**. **The trailing half of that sentence used to
read "which is what `undoRemove` does one at a time", and the 12-23b blind eval DISPROVED it**:
one at a time is the inverse only if she taps the pills BOTTOM-UP, and tapping the top one first —
the obvious order, and the one her eye starts at — restores in removal order and writes
**`[9102, 9101]`** to the blob, where it survives a reopen. So §91's close path is exact and §90's
own control is not, which is the same defect this row was written for, surviving in the half the
row does not drive. Display-only (`periodPaycheck` is order-independent, verified in that eval) and
**filed rather than fixed** — it is the restore path for her saved shifts, which is hard line 4, so
it gets a run that can measure it rather than a patch at the end of one. `BACKLOG.md` → P2.
**§90's undo region carried the identical flaw** in the order of the lines she SEES, which would
have made the lines disagree with the list a close now writes; break 7 is that revert and reds H2
**alone**. N=1 forces the outcome of any ordering claim, so the two-removal row is the only place
either could surface. (b) Row E had **no break that could red it** until one was written for it
(the 12-13b rule): `dismiss` returns at `if(!dirty)` before the acknowledgement, so break 9 — the
toast fired unconditionally — reds CONTROL G alone and leaves E green, and break 10 moves the
toast **above** that guard, which is the "tell her every time" edit and the only one that reaches
it; read "1,611" until §90 gave a removed shift a way back
2026-12-22 — §89 made every pixel of `Edit` safe and the seam is now 2px, which is as far as
separation reaches: what it cannot touch is overshooting `Remove`'s **own** 57x44 box, and the
320 row has 13px to spend (§89 break 8: `gap:24` wraps the label). What that mis-tap COST was the
whole of this. Measured at both widths before anything was written, on a day holding one synced
`7:00 PM · Night ×12h`: the row simply vanished — `[role=status]` **empty**, `toast` **null**,
**zero** controls anywhere matching /undo|restore/ — and on exit the save wrote `shifts:{}` **and**
the feed's uid into `icsIgnored`, so NurseGrid stops tracking that shift for good (the loss §66
exists to mitigate, reached by accident rather than on purpose). **The dose is neither a confirm
nor separation, and a measurement is why**: `remove(id)` only filters the sheet's own `list` and
sets `dirty` — the blob mid-sheet still held the row with `icsIgnored:{}` at both widths, and
nothing is written until she exits — so inside that window a perfect recovery costs **no friction
on a deliberate delete**, which is the common case, since CLAUDE.md's own repair path for a
mis-coded synced shift is Remove + re-add by hand. A confirm would tax that case to protect the
rare mis-tap and still leave it unrecoverable once confirmed. The line sits in the slot the row
left and **restores the shift OBJECT**, so `id`, `icsUid`, `templateId` and `jobId` all come back
and `forgetRemovedIcsUids` never sees it gone — row F reads that off the **persisted blob** past
the 500ms debounce, `icsIgnored` **empty** being the half that matters most because it is the half
she cannot see. `removedAny` is **DERIVED** from the undone list rather than a second flag (it used
to be set true and never cleared, so a removal she took back still read as one), which is what
keeps the label, the acknowledgement and the offer from disagreeing — and the acknowledgement needs
no help at all, because it is counted from the rows actually WRITTEN against `existing`, so an
undone removal is already silent (row H). **It costs NEGATIVE height**, measured rather than
claimed: the line is shorter than the row it replaces, 1299 → 1285 at 320 and 1249 → 1235 at 390.
Display only (Invariant 3): no expression moved, the extracted core **byte-identical**, and row B
pins the line as carrying no `$`, so the wage-core-creep direction fails in this band and nowhere
else (break 12 appends a literal `$744` and reds it alone). Forty-five assertions, **eighteen
measured breaks**, every substantive row covered, one of them a CONTROL — row J drives a removal
she does NOT take back and requires it to still go, uid and all, because a build whose undo
auto-restores passes every other row here.
**THREE of those rows were findings about my own build or my own assertions.** (a) The first build
re-created §89's hazard one line up: `.undo-link` and the next row's controls are both 44px boxes
bleeding 14px past their text, so with no margin they overlapped by **5.5px** vertically, and at
320 the undo link's x-span (203–252) crosses `Remove`'s (234–291) — `elementFromPoint` **inside
`Undo`'s own box** at x=243, y=188..193 returned `danger-link`, so a tap at the lower-right of the
RECOVERY control deleted the SURVIVING shift. Closed with `margin`, never `padding`, because
padding is inside the hit area (§87's measured lesson), and dropped on the last line where nothing
follows it; break 4 is that build and reds row D at `gap -5.5px / danger=true`. (b) Row L's first
draft composited every ancestor background and was wrong in the direction that matters — the scrim
is a **SIBLING**, not an ancestor, and `backdrop-filter` is invisible to `getComputedStyle` — so it
read the declared cream and **break 8b, the ink put back to plain `--sage`, failed ZERO rows**. It
samples real screenshot pixels now: the ground is rgb(230,229,226), `--sage-ink` is **7.53:1** and
plain `--sage` is **4.49:1**, a hair under the floor rather than the 3.99 a read against a
different sheet's ground suggested. (c) Row C swept the control's box **inclusive of its edges**,
and a 49.0px box measures 48.5 on another build, so a boundary pixel rounded out and a strict
equality failed a correct page — §89's gap row's mistake exactly, caught here by break 8b. It
sweeps the interior now, with a floor so the narrowing cannot empty it. Break 12's own first
version was the fourth: it called `shiftGross` from the render, killed the page and reported ten
red rows on `no read`, which is an aborted render and not a failed assertion.
**The blind eval scored that build 7 against a predicted 7 — an exact prediction — and then found
the hazard the seam rows could not, which shipped the same night (rows P, Q, Q2, R, S).** The first
build hoisted every undo line to the TOP of the list, and on a two-shift day that slid the
SURVIVING row's `Remove` from y 219-263 to 216-260 at 390 — onto the pixel her finger had just
left — so `elementFromPoint` there returned `danger-link` and a genuine **120ms double tap removed
BOTH shifts**, writing `shifts[day]` null and suppressing both NurseGrid uids. That is §80's
measured lesson (a neighbour retiring and sliding a control under her thumb) arriving inside the
fix for a seam, and it made this build's own sentence false: the line was not *"where it had
been"*. The line now sits **at the index its row sat at** and **holds that row's whole slot** —
40 + 14 is exactly `.row-item`'s 45 + 9 — so the survivor's `Remove` is **byte-identical** before
and after (157-201 at 320, 164.6-208.6 at 390) and the 14px still leaves the 12px seam, because
the 44px link centred in a 40px box bleeds 2px.
**That arithmetic is narrower than this paragraph claimed, and §91's blind eval measured it
(2026-12-22b): the slot-hold holds only while the row fits ONE line.** With a differential renamed
to `Night shift differential premium` the row is 89px at 390 and 106px at 320 while the undo line
collapses to 40/56px, so the survivor's `Remove` slides **up 44.0px (390) and 45.0px (320)** — the
thing "byte-identical" was written to rule out. No live hazard was found: a second tap at the old
pixel returns a plain `DIV` or `DIV.undo-row`, never a control, so the measured defect §90 exists
to stop does not reappear. The over-claim is what is corrected here — row Q pins the single-line
case and nothing pins the wrapped one. **Break 16 reproduces the eval's finding as six
red rows** (`order=["undo","row"]`, the survivor moving 54px, `undoRows=2 rows=0`). Row Q2 is the
only row the slot's HEIGHT can fail and it was written because break 17 reddened row D alone:
Q removes the LAST row, where nothing above it can move, so the inverse case had to be driven
(break 17 now reds Q2 at `211 → 197`). Row S is the eval's other same-night fix: the
`Shift removed.` toast only fires on EXIT, so inside the sheet a removal was **silent** to a
screen reader with `document.activeElement` back on BODY — `role="status"`, not nested in another
live region (§76, §81 row B2a). Eighteen breaks in all (break 4 retired as a duplicate of 17, which reds its row and one more). Two further findings were **verified and
filed rather than fixed**: the X and the scrim still COMMIT the removal with a toast carrying no
undo, which this build makes worse-shaped by teaching recoverability (pre-existing, and the eval's
own stated wish — **shipped the next run as §91**, by making a close restore the removal instead); and `Undo` has no fixed muscle-memory x, following a 181px sentence and landing
at x 14-63 when a 28-character differential name wraps the line — pinning it right would put it
back in the destructive column; read "1,580" until §89 stopped a tap aimed at
`Edit` deleting the shift 2026-12-21b — the day-sheet row is the only place in the app where TWO
bleeding 44px controls sit side by side, and `Edit` and `Remove` were overlapping by **6px**,
because `gap:10` meets two `-8px` horizontal margins. That is **width-INDEPENDENT** — measured
identical at 320 and 390 — and the 2026-12-19 blind eval that filed it had hit-tested `Edit`'s
CENTRE, at 8% from its left and at its top-left, got `BUTTON.edit-link` from all three and graded
it cosmetic. **Nobody had swept the SEAM**, which is §87's own lesson arriving one surface over.
Measured here before anything was written, at both widths, on a day holding one
`7:00 PM · Night ×12h`: `Remove` is later in document order, so it WON that band — of the 11
pixels between the two WORDS exactly **one** belonged to `Edit`, `Edit`'s own 40px box was
**33/41** safe, and a real `mouse.click` 4px inside `Edit`'s right edge **dropped the row**, with
no `[role=status]`, no toast and no undo. Then the primary button relabelled itself `Save day` →
**`Save changes`** — the word that completes the deletion — and tapping it persisted `shifts:{}`
**and** wrote the feed's uid into `icsIgnored`, so NurseGrid stops tracking that shift for good
(the loss §66 exists to mitigate). Hard line 4 arriving through the layout, on every row, at every
width. The fix is `margin-left:0;padding-left:0` on this row's `Remove` alone: **`margin-left` is
the load-bearing half** (break 3 drops only the padding and the 6px overlap comes straight back,
which is §87's padding-is-hit-area lesson arriving inverted) and **the padding is what makes it
free** — the two 8px values cancel, so `Edit`'s box, `Remove`'s text and the row's height are
byte-identical to before (45px default, 80px wrapped, both widths) while only the owner of the 8px
band changes. `Remove` keeps a **57x44** target, because a seam is never bought by shrinking the
destructive control (§87 row D, pinned by row E and red under break 4 at `65x28`). Display only
(Invariant 3): no expression moved, the extracted core **byte-identical**, and nothing in the band
reads or prints a figure. Twenty-two assertions, **eight measured breaks**, every substantive row
covered, four of them CONTROLS — D (`Remove` at its own centre still removes, which "no pixel of
this deletes" is otherwise cheap to satisfy by breaking `Remove`), E (the 44px target and no
overlap), H (the **scoping**: every other `.danger-link` in the app sits beside a NON-control and
keeps its bleed; break 6 drops the scope and reds it **alone**) and the FLOOR, which asks whether
both controls are **drawn and actionable** rather than merely present — §87 break 5's vacuity door,
and break 5 here is the same `pointer-events:none` shape, reding the FLOOR with D.
**Two of my own rows were findings rather than the app's.** (a) The gap row first tallied the
pixels between the two words **inclusive of its endpoints**, and its own endpoint is `Remove`'s
first glyph, which must belong to `Remove` — so it failed a correct build at both widths, and a
count over a box edge landing on a fractional pixel is a coin flip on font metrics (the 12-14b
lesson). It asserts the **relationship** now — the destructive control's hit area may not reach
back past its own label — with the gesture half carried by row B2, a real tap at the gap's
midpoint (x=229 / x=299, which deleted the shift on the shipped build). (b) Row H also pinned the
row's own resolved values, so **break 2** — the plausible one-declaration repair, `margin-left:0`
alone, which leaves every other `.danger-link` untouched — reddened a row whose message says *"a
Settings danger control keeps its own 8px bleed"* about a build where it does: the same
false-accusation shape as Invariant 4's old clause. It asserts the scoping and an anti-vacuity
half, nothing more. **And break 7 failed ZERO rows, which is a finding about the fix's own
comment** (the 12-10b rule by the zero-rows door): deleting the row's `onClick` — the `.row-item`
tap the comment named as what makes the leftover band recoverable — changes nothing, because the
band a thumb lands in is `Edit`'s own right padding and the fallback is only 2px wide. The comment
was corrected rather than a row added. The break that earns its place instead is **break 8**, the
obvious "just add space" repair (`gap:24`): it reds the gap row and the wrapped-row row at both
widths **and the zero-cost row at 320**, where the extra 14px exceeds the 13px of free space
`space-between` leaves and wraps the label onto a second line — which is why the dose is the bleed
and not the gap.
**The blind eval scored that build 8 against a predicted 6 — beating the prediction, and it
verified the fix in BOTH directions by checking out the previous build**: on `0e910ad` it measured
`Edit` 261.6-301.6 against `Remove` 295.6-361.0, `elementFromPoint(299,199)` → `BUTTON.danger-link`,
and a real click there took `localStorage` from `[{id:112,…}]` to **`null`**; on this one all 40 of
`Edit`'s pixels resolve to `BUTTON.edit-link`, four real taps across it each open the editor fully
prefilled, and a save keeps `id`, `icsUid`, `templateId` and `jobId` with `icsIgnored` still `{}`.
**Then it measured the half the seam does not reach, and that shipped the same night (rows L, M, N,
P, O)**: the one IRREVERSIBLE action on this sheet was the only one with **no acknowledgement** —
a benign hours edit toasts `✓ Shift updated.` while a removal closed the sheet with `toast` **null**
and the shift gone, 15 → 14. And **both** exits commit it, the primary button *and* the X, because
`remove` sets `dirty` and `dismiss` persists a dirty sheet — so "she can back out by closing" was
never true. **§91 reversed that half on 2026-12-22b**: a close now restores a pending removal, and
§89's row M, which pinned the old behaviour, is INVERTED rather than deleted. CLAUDE.md had recorded `removedAny` as deliberately excluded from that acknowledgement
because *"that path keeps the acknowledgement it already had"*; the sheet CLOSES, so there was
none — the **fifth** night running that a recorded reason did not survive a measurement (the 12-16
rule). The count is **derived from the rows actually written** (`existing` minus what `onSave`
receives) rather than from the `removedAny` flag, which is a boolean and would say "Shift removed."
about two — break 11 is that edit and reds row N **alone**. The irreversible outcome is named
**first** in the chain, because a removal plus a correction in one tap used to say only
`Shift updated.`, which names the recoverable half; break 12 reverses the precedence and reds row P
**alone**. Twelve measured breaks in all. **Row M was vacuous on its first measurement and said so
by accident**: the X is `.sheet-h .back[aria-label="Close"]`, not `.btn-ghost`/`.sheet-x`, so the
helper clicked nothing, read an unchanged blob, and looked exactly like *"closing does not
persist"* — the §50/§51 abort lesson arriving as a false NEGATIVE rather than as a timeout. The
click's return value is asserted now, and the row then **confirms the eval's finding
independently**. The eval's own ask — *"real separation rather than 2px"* — is **filed, not taken**:
`Remove` is still an unconfirmed irreversible delete 10px from `Edit`, and the remaining doses are
a confirm (friction on a deliberate action) or moving the control (the 320 row has 13px of free
space, measured), so it is `docs/nightly/ideas.md`'s business and not a declaration's.
**And adding that acknowledgement turned two §88 rows RED, which is how a PRE-EXISTING
tap-swallowing defect on the app's primary action was found** (rows Q and R). `.toaster` is
`position:fixed` at `bottom:22px`, and since §79 made the Add-a-shift sheet's footer a real sibling
at the bottom of the sheet — and §82 put the primary button in it — a toast lands directly **on**
that button. Measured at BOTH widths before anything was written: it covers **35 of the button's 50
rows (70%)**, `elementFromPoint` at its centre returns `toast success`, and a real `mouse.click` on
`Save day` **did nothing**, with the sheet still open afterwards. The sequence is ordinary on a
phone — save or remove on one day, tap the next day, tap the button, all inside the 3600ms a toast
lives — and it has been live since §82, because `Shift added.` and `Shift updated.` sit in exactly
the same place. **Nothing in this repo could see it**: no row read a toast and a sheet control on
one screen, and the two existing toasts fire at the end of a flow rather than in the middle of the
next one. The fix is §77's and §80's ruling applied rather than re-derived — a thing floating over
a column of controls steals their taps whichever way you point it, and for an **announcement** the
answer is to hand them through — so `.toast` is `pointer-events:none` and its `onClick` is gone,
because a handler on an inert node reads as a control that does nothing. What is given up is
dismissing a toast early; what is bought is that it can never swallow a tap aimed at the one
control that sheet exists to produce. Row R is the CONTROL, because **hiding** the toast would also
stop it stealing taps and would throw away rows L..P: break 14 is `opacity:0`, the naive repair, and
reds R **alone** at both widths, while break 13 restores `pointer-events:auto` and reds Q at both
widths reading `35/50 rows, centre=toast success, tap closed the sheet=false`. Fourteen measured
breaks in all; read "1,534" until §88 stopped the pinned money card
calling a phantom shift "this shift" 2026-12-20b — `.preview` is the one figure this sheet exists
to produce (§67 pinned it, §79 made it the footer, §82 put the primary button under it) and its
heading was `editing ? 'This shift pays' : 'This shift adds'`, whose second branch is false on any
day that already holds a row. Measured at both widths before anything was written, on a day holding
one saved `7:00 PM · Weekend night ×12h` worth `+$942 / +$733`: the card read **`This shift adds
+$864 gross · about +$673 take-home`** — the blank ADD draft, lit on `Night`, for a shift nobody
logged, LOWER than the shift she actually has, in a definite voice, directly above a button reading
**`Save day`**, which commits `listWithEdit()` and DISCARDS that draft. **The sharpest case is not
the pristine one**: tap `16h` on that same day and the card promises `+$1,152 gross · about +$897
take-home` while the button still says `Save day`, so a configured draft on a populated day is
silently dropped unless she taps "+ Add to this day" (§68's measured 24-paid-hours route) — the
heading was a definite promise in exactly the state the app was about to break it. The fix is
**DERIVATION, not new copy**: the heading reads the same `commitDraft` the primary button two nodes
down reads, so the card and its own control cannot disagree about whether this figure is about to
become real — one binding read by both, §85's rule for `offDay`. `commitDraft` is false in
precisely the three states where the tap will not create it: a populated day (rows A and E), a
PTO-only or note-only day (`hasOtherContent`, whose own comment names the phantom `Night ×12h` —
row F), and a day she just emptied and has not touched since (the 2026-10-15 phantom-hours report —
row I). "Another" only where a shift really exists, so the sentence is **derived** rather than one
string with a conditional word poured in (break 3 is that string and reds F and I alone). Display
only (Invariant 3): `previewGross`/`previewNet` untouched, not one expression moved, the extracted
core **byte-identical**, and the band fails in the wage-core-creep direction and nowhere else — row
G pins the heading as carrying no `$` and no hours count (break 5) and the populated day's figure as
**byte-identical to the blank day's**, which **break 6 reds ALONE at both widths** by pricing the
draft at the saved row's type (`+$942` against `+$864`). **ZERO height cost, measured rather than
claimed**: `.preview .k` is 15px in every one of the five states at both widths and the footer is
byte-identical at 154px (320) and 136px (390), because the longest heading still fits one 12px line
in 242px of content. Twenty-six assertions, **eleven measured breaks**, every row covered, two of
them CONTROLS. **Break 2 is the one worth keeping**: the plausible implementation — gate on
`draftIsPristine` rather than on `commitDraft` — reds row E *and* **CONTROL C**, because on a blank
day the pristine draft then falls through and §67's own `This shift adds` becomes `A shift here
would add`, so the obvious repair breaks the case it gets wrong AND the case that was right. **And
one row had no break that could red it until one was written for it** (the 12-13b rule): H2, the
footer-unmoved row, is satisfied by construction while every state's heading is one line, so break
11 lengthens ONLY the `list.length` branch and reds it at `169/154/154` and `151/136/136`. Every
date in this band is read off the **rendered grid** rather than pinned, which is the 2026-12-20
lesson applied rather than re-learned, and the weekday is chosen mid-week so the weekend offer's
own height can never move the footer H2 compares.
**The blind eval scored that build 3 against a predicted 6 — the worst gap in the loop's history —
and it overturned the bet's own second clause rather than its execution, which is the half worth
keeping.** The bet ended *"the button under it says Save day, so the two finally agree"*, and that
is **false of the SCREEN**. Driven by the eval in exactly the state this band is about: the sheet
says **three** things at once — heading `Add a shift`, card `Another shift here would add +$1,256
gross · about +$978 take-home`, button `Save day` — and that button then **closes the sheet having
written nothing**, with no toast, the day's one original row intact, and the ghost `+ Add to this
day` (the only control that honours the card) measured at y **1228-1279** at 390 against a 475px
scrollport and **1305-1356** at 320: **753px and 937px below the fold** at the opening scroll,
named nowhere in the footer. So §88 made the card **truthful about what the app does** and did not
make the screen **coherent**, and row B's original label — *"the heading's voice MATCHES the
primary button"* — asserted the stronger, false thing while its measurement only ever held the
weaker, true one. The row is renamed to what it holds and its comment records the drive; the
measurement itself is unchanged, so all eleven breaks still bind. This is the same shape as
2026-12-20's own lesson arriving one surface later: a hazard that was **documented in the fix's own
comment** and then shipped as a label for itself. The honest repair is the BUTTON (a populated day
whose primary action banks the configured draft — not display-only, because `commitDraft`'s
sibling clause is the 2026-10-15 phantom-hours fix) or the ROUTE (`+ Add to this day` reachable at
the opening scroll — §82's footer budget), and both are `docs/nightly/ideas.md`'s new top item at
**8.3**, above anything §88 closed. The eval's second finding was **verified and filed rather than
fixed** (`BACKLOG.md` → *Needs a dedicated session*): the card says *"adds"* and is **$193 light,
33%**, once the week passes 40 hours — 36h seeded, the card reading `+$744 gross · about +$579
take-home` while adding it moved the hero `$1,738 → $2,510`, **+$772** — which is
`keepRatioOf`'s recorded rates-only approximation meeting the one word that turns it into a
marginal claim, in the direction that makes a per-diem turn a pickup down; read "1,512" until §87 moved the "stop asking" control off
the primary action's edge 2026-12-20 — the import stepper's confirm card carries the manual-sync
opt-out directly under `Confirm`, placed there and made shrink-to-fit on purpose in 2026-10-22 as
*"the hardest thing on the card to hit by accident"*, and the one thing nobody had measured was the
SEAM. Measured here before anything was written, at the scroll the card opens at: `.sheet
button.opt` began at **exactly** `Confirm`'s bottom edge at both widths — **gap 0px** — with its own
`padding:6px 0 0` INSIDE its box and therefore inside its hit area, so `elementFromPoint` at dy 0,
2, 4, 8, 12 and 16 below `Confirm` returned `BUTTON.opt`. **The pool's framing of this as a
320-only defect was right about the CENTRE COLUMN and wrong about the control**: at 320 Confirm
`[451,500]` x 76-298 sits centred over the opt's 22-210 span (60% of its 222px width, the centre
included), while at 390 Confirm `[547,596]` x 76-368 has a centre at 222 that misses — and its
**left 46% does not**, so at x = 8% and 25% of its width the same band returned `BUTTON.opt` there
too. That correction is why this band sweeps x rather than reading one point, and **break 1 reds it
as a real gesture at BOTH widths**, filing `ics_autosync_pref {manual:true, src:"stepper"}` from a
`mouse.click` 8px below `Confirm`. What the mis-tap costs is why it outranked every tidier item in
the pool (V3/C5/E1 = 15, the top score by a wide margin): it **silently turns automatic syncing
off**, and because the tap deliberately does not dismiss the sheet (§51), `Confirm` still works and
nothing on screen contradicts her — she has switched off the one mechanism that brings her
schedule in, while in the act of accepting a schedule. The real account's own schedule has been
frozen at `shifts:69` since 2026-10-20 with zero `ics_import_done` since 10-10, which is what a
silently-off sync looks like from outside. The fix is **separation, never moving or enlarging the
control** — its placement and its shrink-to-fit size are a recorded decision — so `margin-top:14px`,
the dose §80 took for the same shape one surface over. **`margin`, not `padding`, is the
load-bearing half**, and the 6px already there is the proof: padding is inside the box, so it buys
no separation at all. **Break 2 is exactly that plausible repair** (`padding:20px 0 0`, which
visually pushes the text down and reads like a fix) and it leaves the hit area starting at 0px and
the real tap still turning syncing off at both widths. Display only (Invariant 3): one declaration
on two rules, no expression moved, no figure recomputed, the extracted core **byte-identical**.
**The cost is stated rather than hidden** and it is paid out of headroom, not out of her reading:
the card sat 190px (320) and 298px (390) under the 92dvh cap, so the sheet grows 332 → 346px at 320
and 313 → 327px at 390 and **nothing scrolls** (row E), with `Confirm` and `Back` keeping their
49px and 44x44 (row D, and break 7 — buying the seam by shrinking `Confirm` to 30px — reds it at
both widths). **The confirmation carries the same guard**, which is §80's rule rather than a
nicety: `.opt-done` replaces the button in place, and without the margin on it too the slot shrinks
and `Confirm` slides **11px toward the pixel her finger just left** — break 3 is that edit and reds
row H **alone** at both widths, reading `Confirm moved 11px / seam 0px`. Twenty assertions, **ten
measured breaks**, every substantive row covered, three of them CONTROLS. **One break was a finding
about my own FLOOR row rather than about the app, and it is §80's presence-vs-actionability lesson
arriving by the vacuity door**: break 5 hid the control with `display:none`, and `querySelector`
still finds it while `innerText` still reads its words, so the FLOOR stayed **green** while both
headline rows — the hit sweep and the real gesture — swept clean **vacuously** on a build with no
opt-out on screen at all. The FLOOR asserts that it is **drawn** and **takes its own tap** now
(`elementFromPoint` at its own centre), and break 5 reds it at both widths while **break 6** — one
`pointer-events:none`, the §82 drawn-labelled-inert shape — reds it with row G. **And the sibling
surface had the same 0px seam**: `.sync-banner .row` carries no bottom margin, so the banner's copy
of this control began at exactly `Review`'s bottom edge too. Fixed with the same declaration and
asserted in §50, where the banner is already mounted at that state — **break 9 reds that row alone
at `gap 0px / 12/12 land on the opt-out`**.
**The blind eval scored that build 4 against a predicted 6 and it was right: the static seam was
the smaller half of the hazard, and the fix for it made the bigger half 9px worse.** Reproduced
here rather than relayed. Every one of the eight classify cards puts the primary button at the
**IDENTICAL** rect — `Next@591-640` at 390 and `Next@495-544` at 320, the last card's `Review`
included — and the opt-out was the sheet's **bottom-most element**, so on the card that follows
them it occupied exactly that band (`596-640` / `500-544`), taking **20/45** of that button's face
at 390 and **30/45** at 320. After eight taps of muscle memory at one pixel, the ninth landed on
*"stop asking"*: a real `mouse.click` at `Review`'s own centre filed `ics_autosync_pref
{manual:true, src:'stepper'}` at 320, and at 390 it missed only because the centre x (222) falls
outside the control's 22-210 span — the same left/centre asymmetry as the static seam.
**A margin provably cannot reach this, and the first build is the proof**: the control sits above
the sheet's bottom padding, so `margin-top` moves `Confirm` UP and leaves the control exactly where
it was — which is why that build widened the overlap with the previous card's button from 35px to
**44px** while correctly closing the seam beneath `Confirm`. The fix is the **ORDER**: the block
moved **above** the primary row, so `Confirm` is the bottom-most control on every card of this
stepper and now sits at the *identical rect* `Next` and `Review` occupy (591-640 / 495-544).
Carry-over face coverage **0/45** at both widths, and the tap does the thing she walked there to do
— row J asserts that it **closes the sheet**, because "not the opt-out" is not enough: a visible
import she was about to accept is the honest outcome of a carry-over tap, where a silent preference
change is not. The 14px guard moved to the block's **lower** edge, and row A sweeps **both** edges
of `Confirm` (40 samples) because a seam is a seam from whichever side her thumb arrives.
**This also made row H's claim strictly stronger**: with the block above it, `Confirm` is bottom-
anchored, so answering the opt-out cannot move it at all — `moved <= 6` became `moved <= 2` and
measures **0px** at both widths. **Why the 2026-10-22 placement decision was overturned rather than
worked around**: its stated reason was to keep this control away from `Confirm`, which was the right
instinct aimed at the wrong edge — on this sheet *"below the primary row"* means *"the bottom-most
element in the sheet"*, and that is the one slot guaranteed to collide with the previous card. That
is this file's own rule about a guard whose recorded reason did not consider the case that kills it.
**The banner keeps `margin-top` deliberately**: it is a single card with no card-to-card transition,
so its only seam is the measured one under `Review`. Twenty-seven assertions across §87 and §50,
**twelve measured breaks**, every row covered, and **break 11 — the order reverted — reds ten of
them**, naming `36/45 of that button's face` and a real pref row at both widths. **Break 12** is the
§82 drawn-labelled-inert shape aimed at the primary action (its handler no-opped rather than its
`pointer-events`, because a CSS break there stops the walk ever reaching the card and an aborted run
is not a failed assertion) and reds rows I and J. Re-measuring every break against the moved block
is what showed the coverage shift: breaks 1, 2, 4 and 8 red **four** rows now rather than eight,
because with the block above it neither the real-tap row nor the slot row depends on that margin any
more — **the ORDER is what carries this property, and the margin is now defence in depth**;
read "1,487" until §86 told the import stepper's first card how
big the plan behind it is 2026-12-19b — **the PULSE found this one, not a persona, and it is three
visits deep on the ONE real account**: her last three sessions are identical in shape
(`ics_sync_done` → `ics_sync_result {changes, nursegrid}` → `session_end`), staying **4s on 11-15,
41s on 11-19 and 5s on 12-19**, with `shifts:69` unchanged across all three and **zero
`ics_import_done` since 2026-10-10**. The 12-19 feed carried 85 events and built `classify:51` in
`cards:8`. So the **substitution half of the positioning is dead in the field** — her BadgeBudget
schedule has been frozen for 34+ days while the feed keeps offering ~50 entries, one questionnaire
card at a time. Reproduced here at both widths before anything was written: card 1 reads
`Import schedule / 1 of 9 / 9 shifts like Mon, Dec 21 · 6:00 AM · 12h / What kind of shift is
this?` over seven chips and `Next`. **Nothing on it says 51**, nothing says the chip is **already
chosen** — `answers` is seeded with `icsDefaultAnswer(g)` for every group at both mount sites — and
the card that does say what will happen (`Add 51 shifts?`) is **eight taps away**. "1 of 9" counts
QUESTIONS, which is the difference between a short form and an unknown one. Three changes, one
feature: the progress line names the entries behind the questions, the first card carries the route
to the summary, and the summary names the pay types it is about to accept — and that third part is
what makes the second honest, because a jump to an uninformative summary is worse than no jump.
**The safety property is the headline row**: every card arrives already answered, so eight `Next`
taps without touching a chip commit exactly what the jump commits, and row D asserts the two
summaries are the **SAME STRING** rather than that each says something — a jump reaching a
different plan would be a data change wearing a navigation change's clothes (hard line 4). Break 10
is that edit (`answers:{}` on the way through) and reds D with the mix row. Row E is the other
half, read off the **persisted blob** past the 500ms save debounce rather than off the sheet: the
jump writes nothing, Confirm is still hers. Break 9 — the jump wired to `onConfirm`, a write
wearing navigation's clothes — reds six rows including both of E's clauses, and only one of them
before the debounce wait was added. Display only (Invariant 3): the mix is `g.items.length` summed
per answered type, resolved through **her own differential name** first exactly as `movedTypeNote`
does (break 6, printing the stepper's chip label, reds that row alone — the fixture reads
`28 Day (regular)` where the chip says `Day`), the extracted core is **byte-identical**, and row I
pins the mix as carrying no `$` and no hours count, so the wage-core-creep direction fails in this
band and nowhere else (break 8 reds it and the sum row). **Zero height cost, and that is a
constraint rather than a nicety**: at 320x568 the classify sheet is **514px of a 522px cap**
(`max-height:92dvh`), so the size rides the progress row rather than taking a line of its own —
after, the sheet is **479px at 390 and 514px at 320, byte-identical to before**, and break 4 (the
obvious implementation, the size on its own line) reds the no-scroll row at 320 alone at
`scrollH 546 / clientH 523`. The route takes the **empty Back slot** on card 1 only, so cards 2..n
keep the exact row they have today and nothing new is ever adjacent to the primary button (break 2,
offering it on every card, reds the gate row and the untouched-row row at both widths); it is gated
on `total>1` because with one question `Next` already reads "Review" and the jump would save no tap
(break 3 reds that CONTROL alone). Twenty assertions, **twelve measured breaks**, every row covered
by at least one, one of them a CONTROL. **Two breaks were findings about the ASSERTIONS rather than
about the app, and both are §50/§51's lesson arriving by doors that guard did not cover.** Break 1
(the jump deleted outright) reported **2 red and no tally at all** — the run ABORTED on a 30s
locator timeout, and an aborted run is not a failed assertion; swallowed through a `.count()` guard
it reds **11**. Then break 12 (the jump drawn, labelled and **INERT** — one `pointer-events:none`
declaration, with nothing visual saying so) did the same thing for a different reason: `.count()`
guards PRESENCE, not **actionability**, so Playwright's own wait hung and the section reported
**0 red**. The tap is `force`d now, which is the more faithful gesture rather than a shortcut — a
real finger lands at that point and whatever is painted there receives it — and break 12 reds
**7**, §80's measured defect caught on a new control.
**The blind eval scored it 7 against a predicted 8, and three of its four findings were about
strings this build had just added — all three fixed the same night.** (a) The mix note read
*"Tap &lsquo;&lsaquo;&rsquo; to change any of them"*, and that route is **false twice over**:
`‹` lands on the **LAST** question (eight taps from the first), and the four type labels do not map
one-for-one onto the eight cards — the fixture's `25 Day (regular)` is three separate cards — so
the biggest number in the sentence had no single destination. It also told a screen-reader user to
tap a glyph that is **never announced**, since that control's accessible name is `Back`. It names
that name now and states how many questions sit behind the mix, with break 14 (the first draft's
own copy restored) and break 15 (the plausible `Edit` wording) each reding that row alone. (b) The
two new strings were **the faintest text on the card** — `--muted-2` measured **3.64:1 at 320 and
3.83:1 at 390** off real screenshot pixels, under the 4.5:1 AA floor, on the one sentence that says
what Confirm is about to accept. Both take ONE ink now (`.plan-note`, so they cannot drift apart
about it) at **6.23:1**, and break 13 — the "match the quiet labels" tidy — reds all four contrast
rows at **4.12:1**. The suite's own composite is **honestly optimistic** and says so: it composites
every ancestor background but not `backdrop-filter`, so it reads the backdrop as rgb(231,230,226)
where the eval's screenshot read rgb(217,217,214), about 0.7 of a ratio apart — the margin here
(5.5 by the stricter method) clears either way, and the neighbouring `Add 51 shifts?` line at
`--muted` is **4.03/4.24, also under**, which is PRE-EXISTING, belongs to every dialog in the app
rather than to this card, and is filed rather than silently restyled. (c) The entry count omitted
the destructive half: on a seed that also removes two logged shifts the first card read
`1 of 11 · 54 entries` while the summary read `… remove 2 no longer on your calendar`, so nothing
on the first screen hinted the plan **deletes** anything. It reads `51 new` now, which is what the
classify items actually are. **The fourth finding was verified and filed rather than fixed**
(`docs/nightly/ideas.md`): the escape hatch is card-1 only, so one habitual tap on the solid
primary button destroys it and the remaining route is seven more `Next` taps — the gate is
deliberate (nothing new is ever adjacent to the primary button on cards 2..n, and a third control
in a 276px row at 320 is the cost of widening it), which is exactly the kind of recorded reason
the 12-16 rule says to re-read rather than trust. One pre-existing hazard it also measured, filed
with it: at 320 `Only sync when I tap "Sync now"` begins **0px** below `Confirm`, and
`elementFromPoint` 4px and 8px below Confirm's bottom edge both return `BUTTON.opt`, so a low tap
on Confirm silently turns automatic syncing off; read "1,460" until §85 gave the SAVED ROW the same answer at rest
2026-12-19 — the footer offer has been the only voice on this question since §68, and it
structurally cannot reach a row she has already logged: `list.length>0 && !editing` silences it on
any populated day, for a reason that is still good — on such a day its tap re-types the blank
DRAFT, her saved row keeps its own type, and the only way to act on it is "+ Add to this day",
which stages a SECOND shift (§68 measured 24 paid hours on one Saturday). So the gap was never a
bug in that gate; it is **the half that gate was never able to cover**. Measured before anything
was written, on an iPhone 13 at BOTH widths, on Sat 2026-09-05: a saved `Night ×12h` and a saved
`7:00 AM · Night ×12h` rendered as exactly those strings with `.wk-hint` **null**, while the
differentials SHE typed say a weekend chip pays more — **+$6.50/hr and +$1.50/hr** on today's
defaults, and §77 records a real unit where the same shape is worth **$140 a shift**. The one
surface that prints the contradiction was silent about it. It closes with **information, not a
second tap target**: the tag states the chip, and the row tap she already has (§72b) opens the
edit where the real offer lives (§81), so tag → tap → offer → one tap reprices it, which rows F
and I drive end to end rather than assert in pieces. **Reused, never restated**:
`weekendSuggestion` is called with the ROW's own `shiftType` and `start`, so every one of its
silences comes across for free — no start is no evidence on a lit weekend chip (§84 row C), a
counterpart that pays LESS (clause K) or is `active:false` or is a different KIND says nothing,
and a clock that AGREES retires it. Three gates are the tag's own, each with its own break: the
row being **edited** gets no tag, because the footer strip is making that exact claim about that
exact row and two copies of one sentence are two things that can disagree (§77, §80) — break 5
reds row F alone; **`off` is unconditional**, the same ruling the footer takes, because a day she
marked off is one she is telling the app not to price and that is still true for a row sitting on
it — break 6 reds row H alone; and `offDay` is **one binding read by both**, so the tag and the
strip cannot drift about whether the day is off. Display only (Invariant 3): `weekendSuggestion`
compares two stored `amount`s of the same `type` and prices nothing, the tag names a stored
differential, the extracted core is **byte-identical**, and row J pins the tag against
`/^[A-Za-z][A-Za-z ]+ pays more$/` — no `$`, no figure of its own — so the wage-core-creep
direction fails in this band and nowhere else (break 9, the tag naming `+$6.50/hr more`, reds rows
A, B and J). **The cost is stated rather than hidden**: a tagged row grows **45px → 69px** at BOTH
widths, because `Weekend night pays more` does not fit beside `7:00 AM · Night ×12h` at 390 either
— so the tag takes the second line, which is exactly where it is wanted and is why it sits
**last** in the wrap line (every tag before it is a fact about the shift; this one is advice, and
it should be the one that wraps rather than push the bold label or a pay tag down). Row E reads
that as geometry rather than DOM order, and **break 7 — the "put it first" tidy — reds it at both
widths together with row B**, because the tag then takes line 1 and the label the second. Row G is
the 12-14b question asked of a new token: the tag borrows `--wheat-ink`, the footer offer's own
ink, so the row and the strip read as one voice, and it measures **5.92:1** on this white card
against the 4.5:1 floor — break 8, swapping it for `--line` (the "match the quiet bonus label"
tidy), reads **1.27:1**. Twenty-five assertions, **twelve measured breaks**, every substantive row
covered, four of them CONTROLS. **Break 1 is what keeps the four absence rows from being
decorative** — it deletes the tag outright and reds seven rows (A, B, E, J, G, F, I) while C, D, H
and K pass vacuously, which is the 12-13b rule applied rather than re-learned: an absence is
vacuously true on a build where the thing is gone, so the presence rows are what carry them. **And
one CONTROL had no break that could red it until one was written for it:** row C (a row whose
clock AGREES is silent) is held by `k===shiftType` AND by the pays-more comparison, so every
single-clause break left it green — the same shape §84 break 5 found one surface over, where
deleting `k===shiftType` alone failed **zero** rows. Break 12 is the COMBINED edit (the early
return dropped and clause K relaxed to `>=`), and it reds C at both widths. 
**The blind eval scored it 8 against a predicted 7 — beating the prediction for the second time in
three nights — and its two findings split cleanly on Invariant 3.** The first was FILED rather
than fixed and is now that item's THIRD independent confirmation (`BACKLOG.md` → *Needs a
dedicated session*): the tag states a DIRECTION and never a magnitude, so *"which pays most"*
still takes three taps and a memory test — tap the row, tap the offer, and have memorised `+$673`
before the card **replaces** it with `+$733` (**+$78 gross / +$60 take-home**, measured on the row
surface at a $62 base). Its own sentence is the sharpest thing said about this build: a confident
*"pays more"* with no figure *"makes it easier to leave on the table than a silent row did"*.
Naming the delta is `shiftGross`/`keepRatio` differenced across two types and printed, which is
the one thing the nightly may not ship. **The second was fixed the same night and is an a11y hole
this build created**: the tag is TEXT, not a control, so a screen-reader user navigating by
controls — the buttons rotor, a swipe through focusables — never meets it. The eval read `role`,
`aria-label`, `aria-hidden` and `title` all **null** on the tag, and this region's only focusables
are `Close`, `Edit Night ×12h shift` and `Remove Night ×12h shift`, not one of which named the
better-paying chip. The control that ACTS on the row names what is on it now, built from the SAME
`wkRow`, so the two cannot disagree (§80's rule about a second copy) — and deliberately **not** on
`Remove`, because naming a better-paying type on a destructive control is an invitation to the
wrong button. Row L asserts it as a **PAIRING** rather than as a presence (the suffix sits on
exactly the rows carrying a tag), which is what makes it derived: **break 13** drops the clause
and **break 14** is the "say it always" tidy, and each reds row L at both widths alone. The eval's
two remaining findings were verified and filed rather than fixed, both in `docs/nightly/ideas.md`:
an **8px box overlap** between the tag and `Edit` at 320 when a differential is renamed to 42
characters (the row grows 69px → 99px) — graded cosmetic by the eval itself, which hit-tested
`Edit` at three points and got `BUTTON.edit-link` from all of them, and whose PRE-EXISTING half is
the one that matters, since `Edit` and `Remove` already overlap by **6px** at 320 on a default
untagged row; and the blank add draft pricing `+$864 / +$673` for a shift that does not exist
right after she banks the corrected one, which is `list.length>0 && !editing` behaving exactly as
§68 intends and still misleading. Fourteen breaks measured in all, and **all fourteen were re-run
after the a11y clause landed** (the 12-09b rule) — break 1 reds 16 rows now rather than 14,
because row L fails on a build where `wkRow` still resolves and the tag is gone.
 read "1,435" until §84
let the CLOCK tell a lit weekend chip it is the wrong half of the pair 2026-12-18b — `weekendCounterpart` returned null the moment a weekend chip was lit, and that gate’s recorded reason was **retirement**, which `weekendSuggestion` already holds on its own: measured, deleting the early return `k===shiftType` fails **zero** assertions, because the offered chip and the lit chip are then the SAME stored record and the pays-more test is `x > x` — so the gate was refusing a case it was never written to refuse, the **fourth** night running that the binding constraint was a recorded reason that had outlived the thing it described. Measured before anything was written, on Sat 2026-09-05: she taps `Weekend day` — the obvious chip on a Saturday, and the one its own label invites — and types her real **7:00 PM** start; the sheet reads `+$882 gross · about +$687 take-home` with `.wk-hint` **null**, while `Weekend night` is both the chip the clock names and the one that pays, at `+$942 / +$733`. **$60 gross and $46 take-home per shift**, with the app holding both facts — and since §77 pinned that sentence 16px from the figure, its SILENCE reads as *"we checked, Weekend day is right"*. `inferShiftType` is reused rather than restated (>=19 or <5 is a night), so no new threshold is invented and §68’s four boundary rows still hold. **The narrowness is the whole safety argument and row C is what holds it**: a lit weekend chip gets an answer ONLY from the clock — with no start there is no evidence the other half is right, and guessing is worse than silence, the same ruling Holiday still gets. The obvious over-reach is putting the pair into `WEEKEND_COUNTERPART` itself, which passes every row in §84 **except** C and the two FLOORs and fails §68’s own no-start controls — two of which were **cheap probes added here**, because on the default numbers `weekend-day` (+$11.50) pays less than `weekend-eve` (+$16.50), so the pays-more clause refuses a widened map for the wrong reason and masks it, which is the masking §68 already measured twice at 41/0. Display only (Invariant 3): the same button calling the same `setType` the chips call, `weekendSuggestion` compares two stored `amount`s of the same `type` and prices nothing, the extracted core is **byte-identical**, and row P pins the figure as BYTE-IDENTICAL before and after the offer appears while row Q pins the strip as carrying no `$` and no hours count of its own — so the wage-core-creep direction fails in this band and nowhere else (break 12, the time input’s `onChange` calling `setType`, reds both at both widths). **Clause K is untouched and that is deliberate**: the correction that pays LESS stays silent (row E, `Weekend night` lit on a 7:00 AM Saturday), because saying *"this is priced too high"* means naming the lower figure, which is Invariant 3 and stays in `BACKLOG.md`. Twenty-five assertions, **twelve measured breaks**, every substantive row covered, nine of them CONTROLS and two FLOORs. **One break was a finding about my own CLAIM rather than about the app**, and it is the 12-13b rule arriving by the zero-rows door: break 5 deleted `k===shiftType`, the clause both this file and §84’s own comment named as what retires the offer, and it failed **zero** rows — the comparison is what holds termination and the early return is defence in depth, load-bearing only if that test is ever relaxed to `>=` (the plausible *"offer it even when equal"* tidy). Both comments were corrected and the break is now the COMBINED edit, which reds exactly rows D, J and L. **And two §68 rows had their premise changed by this build, which was done out loud rather than quietly**: the lit-weekend pair WITH a start moved out of §68’s *"a start never talks the hint past..."* control into §84, where both directions are asserted, while the weekday and Holiday silences in that row are untouched. `shift_weekend_hint` carries **`swap:true`** on this path — absent otherwise, the `app_open`/`fresh` rule — because it is the only way to tell it apart from §68’s original offer, which also carries `start:true`, and because this path shipped on an argument rather than on a row in `events`; read "1,415" until §83 stopped the overtime paragraph
stating the app's own guess as her history 2026-12-18 — §76 put one sentence on the paycheck
FIGURE and its blind eval found the surface that sentence never reached: the breakdown's overtime
note, measured here reading `Includes $288.00 of overtime — 8 hrs past 40 in a week, paid at half
your $72.00/hr regular rate on top of straight time.` on a paycheck where **every one of those
hours was seeded by the app**, 414px below the clause qualifying the figure. That is worse than an
unqualified number and the distinction is the whole of this build: a figure she can sanity-check
against her stub, a stated CAUSE she cannot — and for a nurse fuzzy on overtime rules it teaches a
confident and fictional thing about her own schedule, which is the one audience the starter
schedule exists for. One clause, built ONCE in `App` beside `periodSampleNote` and handed to both
`Breakdown` renders, off the **same `periodSampleCount`** the figure's clause, the calendar legend
and the clear-the-sample confirm all read — so what she reads on the figure and what she reads on
the overtime line cannot drift apart (row C asserts that IDENTITY, not merely that each says
something). **Derived, never a template with a number poured in**: an all-example paycheck reads
*"Those are example hours, not hours you logged"* while a mixed one reads *"Your 4 example shifts
count toward these hours too — they are not all hours you logged"*, because with none of the hours
hers there is no "too"; the single hardcoded shape fails exactly row H. **Scoped to the ACTIVE PAY
PERIOD and that is the load-bearing gate**, re-earned from §76: `hasSampleShifts` stays true while
she pages to a paycheck holding none of the seeded fortnight, and the flag sits right beside the
count, so the obvious edit passes every other row here and fails exactly row J — printing *"Your
**0** example shifts count toward these hours too"* over a paycheck with no example in it.
**The blind eval scored it 5 against a predicted 7 and overturned the build's own scope, which is
the half worth keeping.** The first version also spoke on a MIXED paycheck — *"Your 4 example
shifts count toward these hours too"* — and that claim is **false in the direction that matters**,
verified here rather than relayed: four of her OWN 12h shifts in one week (48h, 8 overtime hours)
plus a single 4h example in the NEXT week printed `$288.00 of overtime — 8 hrs past 40 in a week`
**with the clause attached**, and deleting that example left the figure and the hours
byte-identical. The example contributed **nothing** and the app said it counted — this note's own
defect inverted, teaching her to doubt overtime she really worked, which is strictly worse than the
unqualified paragraph it replaced. Whether the examples contributed is the threshold arithmetic and
therefore wage core, so on a mixed paycheck the honest answer is **silence** (§68's clause K, one
surface over) and the figure's own clause already says it twice. The clause now fires **only when
every shift in the paycheck is an example**, where it is true by construction and with no
arithmetic — every paid hour is an example hour and so is every overtime hour, because
`overtimePremiumCents` iterates `shifts` alone and PTO never enters it — and it says the thing
plainly: *"All of this overtime comes from the example shifts, not from hours you logged."* Three
mixed shapes are now CONTROLS (rows A, I, J) and the eval's own seed is kept as regression **row
K**, which is a distinct shape from row A: the example is IN the paycheck and still contributes
nothing, so a gate that merely asks "are there examples in this period" passes J and fails K.
**Break 1 restores the first build and reds exactly A and K.** The n=1 grammar slip the eval also
found (*"Your 1 example shift counts … they are not all hours"*) went with that sentence.
Display only (Invariant 3): counts of ROWS, not one expression moved, the extracted core
**byte-identical**, and row E pins the clause as carrying no `$` and no hours count of its own, so
the wage-core-creep direction fails in this band and nowhere else — how much of the premium the
examples are responsible for is `periodPaycheck` on a filtered shift set, which is Invariant 3's
dedicated session and stays in `BACKLOG.md`. It must not start predicting a DIRECTION either:
"clearing them lowers this" is a claim about a figure. Twenty-one assertions, **eleven measured
breaks**, every substantive row covered, four of them CONTROLS — and the controls are the point,
because the clause is gated on EXAMPLES and not on overtime: four of her own 12h shifts produce
the identical paragraph, and a clause that renders whenever overtime does would tell her her own
logged hours are the app's guess, which is the opposite lie (break 2 reds both controls).
**Four FLOOR rows carry the two absence rows**, because rows I and J assert an ABSENCE and an
absence is vacuously true on a build where the paragraph is gone — break 10 deletes the note and
reds all four, which is the 12-13b rule applied rather than re-learned. **Two rows were findings
about the ASSERTIONS rather than about the app.** (a) The identity row read
`new Set(clauses).size === 1` and was **forced**: on a phone only the embedded card is mounted, so
one render satisfies it however wrong the second would be. It OPENS "Your paycheck math" now, and
row G asserts that the second render is reachable so that G2 is a claim at all; break 6 gives the
modal its own sentence off `periodShiftCount` and reds G2 alone. (b) The contrast row composites
**alpha**: `.bd-note` is `rgba(255,255,255,0.55)`, so taking its channels raw overstates the ratio
in exactly the direction that would let the 12-14b defect through — the clause measures **5.13:1**
on this cream card, against the 2.70:1 the same `--muted-2` renders at on the dark hero, and break
5 swapping the ink for `--line` reads **1.26:1**. **And one break was a finding about my own
patch**: break 4 was meant to move the clause below the employer caveat and instead deleted it,
duplicating break 9 at 8 red rows; repaired, it reds row D alone, which is the 12-10b rule
arriving by the too-many-rows door rather than the zero-rows one. Roster 82 → **83**, which costs
two lines — `SECTIONS` and the full-run floor; read "1,394" until §82 put the SAVE BUTTON where she already is 2026-12-17b — the primary action of this sheet was the LAST thing in the scroll content, so measured before anything was written, with one goal set, it was **never on screen at the scroll the sheet OPENS at, at any width, on any day**: rel **1224** of a 357px (Saturday) / 426px port at **320x568** and rel **1174** of a 480/532px port at **390x664**, which is **930 / 861 / 757 / 705px of swiping** to the bottom of nine sections — on a shift where the defaults are already right and she taps one chip. Both of the pool's highest-scoring ideas (7.5 each) converged here, and **§79 is what made it safe**: the footer is a flex SIBLING below the scrollport, so nothing is painted under it and a control there can no longer steal a tap from anything — §77 measured that cost when the footer WAS an overlay, and that premise is gone, which is the **fourth** night running that the binding constraint was a recorded reason a structural change had already retired. It is the SAME node moved, never a copy (two save buttons are two things that can disagree about their label), and it sits BELOW the figure so the footer reads *"here is what it is worth, here is the button"* — which is also what keeps the two footer controls **non-adjacent**, because the inert card sits between them and a tap aimed at the offer landing low therefore cannot save and close the sheet at the old price. After: on screen at **scrollTop 0** at both widths, taking its own tap, with a real `mouse.click` banking the shift and closing the sheet. Display only (Invariant 3): not one expression moved, the label logic is character for character what it was, and the extracted core is **byte-identical**; row F pins the figure as a STRING so the wage-core-creep direction fails in this band and nowhere else. **The cost is stated rather than hidden**: the footer grows by the button's 49px plus its 8px margin and the readable window shrinks by the same — port 357 → **300**, 426 → 369, 480 → 423, 532 → **475** — and on a Saturday at 320 the footer is **222px of a 568px screen, 39%, up from 29%**, which is the pool's own "the unanswered footer is 29% of the screen" item getting worse and is kept in `docs/nightly/ideas.md` rather than argued away. Twenty assertions, **twelve measured breaks**, every substantive row covered, three of them CONTROLS. Break 2 is the sharpest and the one nothing else could see: `pointer-events:auto` dropped from the footer's button leaves it **drawn, labelled and inert** — the tap falls through to `sheet sheet-col`, `saved=[]`, `open=true`, so she taps Add shift and **nothing happens and nothing says so**, from one missing declaration. **Three rows were findings about the ASSERTIONS rather than about the app.** (a) Row C keyed on the class name `preview` and was GREEN under break 3 (`.sheet-foot>*{pointer-events:auto}`), because a card that DOES take the tap returns its `.v` CHILD — so the row stayed green on exactly the build it is for; it reads CONTAINMENT now and reds at both widths. (b) A row bounding what the 57px cost a neighbour was drafted and **DELETED**: its outcome is forced by row E's own ceiling, so no edit could red it that does not red E first (the 12-13b rule) — and its measurement is why, since the last BONUS chip is 271px below the glass at 320 and 116px at 390 where **before tonight it was 214px and 59px**, so at 320 those chips were never drawn and the regression is 390-only and exactly one chip row. The figures ride in row E's message. (c) Row H first aimed at a sibling DIALOG and was looking for a failure this change cannot have — the pattern lab is a `.modal`, not a `.sheet` — so it now refuses the OTHER version of this build: exactly ONE button moved, the ghost stays last in the port, and break 6 (taking the ghost along) reds it with the footer at **275px/48%** at 320. **§75's anti-vacuity floor earned itself**, which is the night's best argument for floors: it caught the BONUS chips leaving the drawn window, so its row E now asks its hit-test question at the BONUS scroll with the floor raised **from two chips to four** — stricter, not looser — while row A is untouched and still reads at the opening scroll. **And one measurement bug was shared by three readers and is now fixed in all three**: §79's, §78's and this one intersected a control's raw rect with the footer's, which counts a CLIPPED straddling control as "painted over" and, since tonight, counted the footer's own child at 100%. Clamped to the port, and **falsifiable in both directions, both measured**: revert the clamp and §79 row H reds on a CORRECT build (`Overtime — pays 1.5× the:16%`), while `overflow-y:visible` still reds four §79 rows naming real victims (`On-call +$5/hr:100%`) and eight real taps moving the figure — so the clamp is a strengthening, not a loosening. Roster 80 → **81**, which costs two lines — `SECTIONS` and the full-run floor; read "1,372" until §81 gave a LOGGED shift the same weekend offer 2026-12-17 — `weekendSuggestion` has read the start time since §68's clause-K mirror and §80 put its offer where she acts on it, and both are about the ADD draft: the sheet-level gate `list.length>0` sent it silent on any day already holding a shift, and its own comment said why — *"There is no in-place row edit yet, so the honest thing is to say nothing"*. **§72 shipped that edit on 2026-12-12**, so the premise ran out five days before this ran and the guard stayed, which is the THIRD night running that a recorded reason outlived the thing it described. Measured before anything was written, on a saved `7:00 AM · Night ×12h` Saturday: opening the day and tapping `Edit` gave `.wk-hint` = **null** while the card read `+$864 gross · about +$673 take-home`, and the chip the app would have offered — `Weekend day`, chosen by the 7 AM start through `inferShiftType` — reads **`+$882 / +$687`** (§77 records a real unit where the same shape is worth $140 rather than $14). The one surface that prints the contradiction side by side was the one surface silent about it. **Why the tap is safe HERE and was not on a populated day she is not editing** is the distinction the single gate could not make: while `editingId` is set, `setType` feeds the same draft `editedShift` overlays onto THAT ROW and `Save changes` writes it back under the same `id` and `icsUid` with nothing staged beside it, where with no row being edited the tap re-types a blank draft her saved row never reads and the only way to act on it is "+ Add to this day" — §68's eval's 24 paid hours on one Saturday. So the gate is scoped (`list.length>0 && !editing`), never deleted, and **break 2 ("delete the gate") fails row D alone at both widths** while the `off` gate stays unconditional, because a day she marked off is one she is telling the app not to price and that is still true mid-correction — **break 3 (one combined `!editing` over both gates) fails row E alone**. One further clause is newly load-bearing: `startEdit` clears `wkTaken`, because with the offer answerable here a later `Edit` on a DIFFERENT row whose type happens to equal the one she took would read *"✓ Now priced as Weekend day"* about a row she never touched — **break 4 fails row F alone**, driven row-to-row, the one switch §72 leaves open mid-edit and the only path reaching `startEdit` without `resetDraft` clearing the flag on the way. Display only (Invariant 3): the same button calling the same `setType` the chips call, `weekendSuggestion` compares two stored `amount`s of the same `type` and prices nothing, the extracted core is **byte-identical**, and row B pins BOTH figures as strings so the wage-core-creep direction fails in this band and nowhere else. Twenty assertions, **nine measured breaks**, every substantive row covered, two of them CONTROLS plus a FLOOR — E0 drives the same seed WITHOUT the Off mark and requires the offer, because otherwise row E is silent for some reason of its own and proves nothing about the gate it names. **Two rows were findings about the ASSERTIONS rather than about the app, and the first is the 12-13b rule arriving by the measurement door rather than by asking:** A3's first draft asserted only the edited row's text and was **GREEN under break 1** — §72 renders that row either way, so the row tested §72 and not this change; it asserts the COMPOSITION now (the row carrying `Editing below` is the one printing the contradiction, and the offer naming the same day and clock is on screen beside it), and break 1 then reds it at both widths. The second cost a correct build a red row: B3 re-asks §80's tap guard with the offer's extra height in the footer — **edit mode's footer is 147px at 390 and 165px at 320 against add mode's 79/97**, which is the taller case §80 never drove — and the first draft read it at the OPENING scroll, where `Save changes` sits at y 1355 on a 568px screen, 1,001px below the footer; it reads at the save scroll now, where the guard measures 14px (320) and 13px (390) with an 8px-low tap landing on `sheet-scroll`, and **break 5 (the port's 14px bottom padding "tidied" away) reds it at both widths**. A third read was checked before it was believed: `.row-item` also matches the sheet's own date header (`.sheet-h .row-item`), so every unscoped row count here was one too many and two rows failed a correct build until they excluded it. What this does NOT fix is stated here rather than left for the eval: she must tap `Edit` to meet the offer, and the row sitting at rest still reads `7:00 AM · Night ×12h` with nothing on it that disagrees — filed in `docs/nightly/ideas.md`, where the row already carries up to five tags on one `flex-wrap` line. **The blind eval scored it 8 against a predicted 7 — beating the prediction for the first time in nine nights — and its three findings split cleanly on Invariant 3, which is the useful part.** Two are wage core and were FILED rather than fixed (`BACKLOG.md` → *Needs a dedicated session*): the offer never says how MUCH more (the card REPLACES `$744 / $579` with `$882 / $687`, so the **+$138 gross / +$108 take-home** delta is knowable only by memorising the first figure, and the bet's own sentence — *"it told me the Saturday pays more"* — is therefore an inference she makes rather than something the app says), and nothing answers *"which type on this day pays most"* (a Saturday `Day (regular)` is offered `Weekend day` at `$882 / $687` while `Weekend night` at `$942 / $733` sits one chip away, **$46/shift** better — correct to refuse, since a 7 AM start does not earn a night differential, and still her second recorded complaint). Both name a new displayed dollar figure, which is the one thing the nightly may not ship. **The third was fixed the same night** and is an a11y hole this build's own reach created: the confirmation REPLACES the button she just activated, so her focus lands on nothing, while the card beside it is `aria-live="polite" aria-atomic="true"` and re-announces the new figure — a screen-reader user heard a number change and was never told which type it now carries. `role="status"` on `.wk-done`, pinned by row **B2a**, which also asserts the node sits OUTSIDE the card's live region, because the "keep it visually together" tidy nests it inside and `aria-atomic` then re-reads the whole card on every chip tap (§76's measured lesson, one node over) — **break 10 (the role dropped) and break 11 (the node moved inside the card) each red it**, and 11 was rewritten after its first version added a SECOND copy, which `querySelector` never reached because the original still came first in document order. The eval's other half of that finding was checked and **declined**: the offer carries no `aria-label` on purpose, since its own text is its accessible name and a second copy of that sentence is a copy that can disagree with the visible one (§80). **One break also caught itself going stale** — b7's patch stopped applying the moment `.wk-done` gained an attribute, and said so only because every break patch asserts its match count, which is the 12-10b rule paying for itself in the same night it was re-read. Roster 79 → **80**, which costs two lines — `SECTIONS` and the full-run floor; read "1,352" until §80 made the strip she can SEE at the moment she saves the one that works 2026-12-16b — §77 put the weekend suggestion in the footer beside the figure and its blind eval made the strip **inert**, keeping the one real control in flow under the SHIFT TYPE chips, because a tappable strip floating over a scrolling column of controls steals their taps whichever way you point it. That was true, and it was a property of the **overlay**: §79 then made the footer a flex SIBLING below the scrollport, nothing is underneath it, and the premise was gone four hours before this ran. The bill for the split was measured here at the scroll she actually saves from (the scrollport at its end), before anything was written: at **320x568** the live `.wk-hint` sat at viewport y **-616 to -556** — six hundred pixels above her — while the dead copy sat at 409-469 directly under `Add shift` (353-402) and over the figure (477-560), the footer 165px of a 568px screen; at **390x664** the button at **-449 to -405**, the echo at 541-583. Both widths then saved `shiftType:"night"`: **`+$864 gross · about +$673 take-home` banked where `+$942 / +$733` was on offer**, after the app had said the weekend pays more TWICE and given her nothing on screen to act on. One node now — a real `<button>` in the footer, with the offer's own wording, one `track('shift_weekend_hint')` call site and no second copy to disagree with it. **The footer keeps `pointer-events:none` and exactly that button re-enables it**, so the FIGURE still hands its taps through (#246, §79 rows D and E); §77 row F asserts both halves in one row, which is what makes "exactly one thing in this footer may take a hit" a property rather than a preference. Display only (Invariant 3): the same `setType` the chips call, not one expression moved, the extracted core **byte-identical**, and §80 row F pins BOTH figures as strings so the wage-core-creep direction fails in this band and nowhere else. Twenty assertions, **twelve measured breaks**, every substantive row covered, two of them CONTROLS. Break 2 is the sharpest and the one nothing else could see: `pointer-events:auto` dropped from the footer's button leaves the strip drawn, still reading *"Tap to price this as Weekend night"*, with its own centre painted by `sheet sheet-col` — the tap falls through to the sheet, the figure never moves and the save banks `night`, from **one missing declaration** with nothing visual saying so. Break 8 (a second control in the footer) fails §79 row J **alone**, reading `stops=1 ["linklike"]`. **§79 row J was re-argued rather than loosened**, which is the one guard this build had to answer to: it read `footFocusable === 0` on the ground that a focusable node here *"would be a tab stop that arrives in the wrong place"*, and that was cheap to assert while the footer held nothing actionable. The hazard is a focus order that DISAGREES with paint order, not a tab stop as such — the footer is the sheet's last element child and is painted below the scroll content, whose own last control is the primary button, so a stop here arrives last **and sits last**. It asserts the narrower, stronger thing now: at most ONE stop, it is the offer, and the FIGURE is never focusable, because focusing a card offers a number as if it could be pressed. That clause is read from `sh.children` rather than from geometry — the first draft compared the primary button's top to the footer's and was **scroll-dependent**, false at the opening scroll where that button is far below the fold, which is the 12-13b family arriving in a row about order. **One run was a finding about an assertion rather than about the app, and it is §79 break 2's hole arriving one section over:** with the live control in the footer, §77 row L reported `PTO`/`Education`/`Appt`/`Off` blocked by `wk-hint` at 390 — and all four were **CLIPPED past the scrollport's edge**, centres at y 550-594 against a port ending at 517, so nothing of them was drawn and the hit test was being asked about a point in the footer. The same four already read as blocked by `.sheet` at 320 **on the shipped build**, and nothing caught it because that row's `byFoot` filter excluded `.sheet`; tonight only changed which node is painted there. Row L takes the `drawn` guard §79 row C was corrected to use, plus the anti-vacuity floor that guard needs (`>= 4` drawn), because "the footer blocks nothing drawn" is vacuously true when nothing is drawn. **The blind eval scored it 8 against a predicted 8 — the fifth exact prediction in nine nights — and then found two mis-tap hazards this build had created at the footer's own boundary, both fixed the same night in #281.** (a) `Add shift` is the last thing in the scrollport, so at the end of the scroll its bottom sat **5px (390) and 6px (320)** above where the footer begins — and the first thing in the footer is now a CONTROL, so `elementFromPoint` 8px below the button returned `wk-hint` at both widths and a save-tap landing low **re-priced the shift instead of saving it**. The port carries 14px of bottom padding for it (a tap guard, not rhythm), measured at 19-20px of real separation. (b) Worse, and the one the eval drove twice: answering the offer retired it, which **dropped the footer 165px → 97px at 320 and 131px → 79px at 390** and slid `Add shift` from `[354,403]` to `[423,472]` and from `[485,534]` to `[537,586]` — onto the pixel her finger had just left, so `elementFromPoint` at the strip's old centre returned `btn btn-primary` and **a second impatient tap 120ms later saved the shift and closed the sheet**. The strip **holds its slot** now, replaced in place by an inert confirmation of the same shape (*"It's a Saturday. ✓ Now priced as Weekend night."*, measured as the identical box at both widths — 60px at 320, 44px at 390, same y), so neither the footer's height nor the button under her thumb moves. Three properties carry it, each with its own break: the confirmation is **inert** (a div in a `pointer-events:none` footer, so the second tap lands on nothing — break 10 makes it a button and fails that row alone), it **stops claiming the moment another type is lit** (it carries the key as well as the name, because "Now priced as Weekend night" over a Weekend day shift is a lie — break 11 keys it on the name alone and fails that row alone), and the row that holds the whole thing re-tests the **pre-tap centre of `Add shift` against the post-tap layout** rather than pinning a height, because the shorter sentence wrapping the same way is a coin flip on font metrics (the 12-14b lesson). **Break 9 reproduces the eval's finding as a red row** — the confirmation removed gives `foot 131→79`, the pre-tap centre hitting `btn btn-ghost`, and a second tap reading `open=false days-with-shifts=1`. **And the tap-guard row's own first draft walked into the lesson its comment cites**: it asserted `gap >= 14`, the figure the CSS declares, and the same correct build measures **14px at 320 and 13px at 390** because the button's bottom lands on a fractional y — so it failed a correct build at one width. The floor is 12px now, still more than double the 5-6px that let the mis-tap through, with the real claim carried by what is painted 8px low. Twelve breaks measured in all, every substantive row covered. Roster 78 → **79**, which costs two lines — `SECTIONS` and the full-run floor; read "1,340" until §79 made the money card the sheet's FOOTER rather than a bar over it 2026-12-16 — §75 (eval 5) moved the content and §78 (eval 3) shrank the card, and **neither could work**, because a bar pinned to a scrollport's foot paints over whatever is at that foot and height only chooses the victim. Measured on the build this replaced, at the opening scroll with one goal set: at **390x664** `On-call +$5/hr` and `Custom (per shift)` **87%** painted over; at **320x568** **all four HOURS chips and the hours field 100%**. The half that makes it a P1 rather than a tidiness item is the tap: the card hands its hits through on purpose (#246, so it cannot steal one), so a finger on the NUMBER lands on the hidden control beneath it — re-measured here with a real `mouse.click`, **not relayed**, at 390 a tap inside the card took `On-call` and moved `+$864 gross · about +$673 take-home` to **`+$924 / +$719`**, and at 320 the buried `8h` turned a 12-hour shift into an 8-hour one (**`+$576 / +$448`**), with `4h` and `16h` giving `+$288 / +$224` and `+$1,152 / +$897`. **Both settings of `pointer-events` are wrong while something is underneath** — `auto` steals the tap from a control she can see, `none` hands it to one she cannot — so the fix is that nothing is underneath. `.sheet.sheet-col` is a flex column: `.sheet-scroll` is the only overflow box and `.sheet-foot` is its SIBLING below it, so the footer begins exactly where the scrollport ends (585/585 at 390, 471/471 at 320) and **nothing can be painted over by construction**. Nine real taps across the card move nothing at either width. **Scoped to `.sheet-col`** so the other eight dialogs keep the one-box behaviour their own rows were written against — the unscoped version is green on every row but the scoping CONTROL. **The cost is stated rather than hidden:** the readable window shrinks by the footer's height (611 → **532** at 390, 523 → **426** at 320), because those pixels were never readable and are now honestly accounted for; the start-time field crosses that line, so **§75 row D was re-stated** — it had read `start.rel < fold` and passed on a 611px fold whose last 65px the card painted over, which is an **eleven-pixel sliver** of a 44px field, as its own comment admitted. It keeps what §75 bought (the field at rel 600, down from 768) and drops the fold clause it no longer owns, with the figure in its message and the gap filed in `docs/nightly/ideas.md`. **Two other rows changed meaning and each is argued in place rather than loosened**, because weakening a row to go green is the one thing the loop may not do: §67 row E asserted the card's RELEASE (`bottom <= btnTop`) as a proxy for *she can reach Add shift* — the column sheet makes that proxy structurally wrong and the property structurally true, so it hit-tests the button now and **breaks 2 and 6 each turn it red**; and §78 row G required the detail to follow the card in DOM order so the card's own SLOT did not move, and the card has no slot in the scroll content any more, so it asserts the relationship the move creates (detail scrolls, figure sits in the footer). Display only (Invariant 3): not one expression moved and the extracted core is **byte-identical**; row F pins the figure as a STRING, so the wage-core-creep direction fails there and nowhere else. Twelve assertions, **nine measured breaks**, three CONTROLS. **Break 2 found a hole in a row before it shipped**, which is the whole reason the breaks run: with `overflow-y:visible` the port's box still ends where the footer begins, so the structural row passes honestly while the content spills straight over it — and the occlusion row keyed "drawn" on the port's RECT, so it excluded exactly the spilled controls and swept clean on a build where **six** real taps moved the figure. It asks whether the port clips now. **Two breaks moved ZERO rows and both are findings rather than gaps** (the 12-13b rule): dropping `min-height:0` changes nothing, because a flex item's automatic minimum size is already 0 when its own `overflow` is not `visible`; and setting the footer's `pointer-events` to `auto` changes nothing, because with nothing beneath it the card cannot hand a tap to a hidden control whichever way that is set — it stays in the CSS so the rule holds by construction, and is claimed by no row. The hazard that replaced it is **break 9**: `pointer-events:none` means a tap passes through, so if `.sheet` ever stopped swallowing clicks the money card would quietly become a dismiss button — row E is what refuses that, and nothing else in the suite could see it. Roster 77 → **78**, which costs two lines — `SECTIONS` and the full-run floor, and **that floor was stale again**: the label read *"all 77 sections"* over a row enforcing 78, the same drift §77 caught a night earlier, so both say 79 now; read "1,327" until §78 stopped the pinned money card burying the controls under it 2026-12-15b — §67 pinned the one figure this sheet exists to produce, which was right and scored 8; what it also did was hold a **four-line** card over the foot of a 611px scrollport, and the blind eval of §75 is where the bill arrived — *"I was tapping the number to see more about it and it edited the shift instead."* Measured at the opening scroll before anything was written: at **390x664** the strip is **101px**, **122px** with one goal set — the state the app asks for on the way in — and it paints over `Charge`/`Preceptor` at 50% (**98%** with the goal) and `On-call`/`Custom (per shift)` at **100%**; at **320x568** it is **119/140px** and **all four HOURS chips and the hours field are 100% hidden**, which is the control §75’s entire reorder existed to lift on screen, with the Overtime toggle at 39%; and on a Saturday the footer also carries §77’s echo, so it is **159px at 390** — 26% of the screen, **seven controls buried at once** — and **195px at 320**. The two detail lines moved OUT into a sibling in flow and the figure stayed in: **65px at 390** with or without a goal, **83px at 320**, Saturday **123/159px**, `Charge` and `Preceptor` clear at 390 and the Overtime toggle clear at 320. **Three properties the placement is chosen for, each carrying a row:** one `.preview` node still, because `.sheet .preview .v` is what the wage rows read (§67 row G); the lines LEAVE the `aria-live` region, which is a small a11y **gain** — `aria-atomic` re-announces the whole card, so a per-hour line and a goal line were being read out again on every chip tap; and **after** the footer rather than before it, so the card’s own slot does not move and §67 row D keeps its margin, which **break 10** is what gives teeth (drop the label as redundant, the card falls to 46px and it releases two pixels before scrollTop 300). Display only (Invariant 3): the same two expressions in a sibling node, nothing re-priced, the extracted core byte-identical, and row F pins the figure as a **string** so the wage-core-creep direction fails there and nowhere else. **What it does NOT fix is stated in the section rather than left for the eval to find:** at 320 the HOURS chips still sit entirely under the strip (they end at 506, it now starts at 461) and at 390 `On-call`/`Custom` are still **87%** covered — **height has a floor**, because a bar pinned to a scrollport’s foot covers whatever is at that foot, and clearing those needs the content out from under it (a flex sheet with its own scroll region), which ~30 geometry rows across §67–§77 read `.sheet`’s own `scrollTop` for. Filed in `docs/nightly/ideas.md`. Thirteen assertions, **eleven measured breaks**, every substantive row covered, three of them CONTROLS. **One run was a finding about an assertion rather than about the app, and it is the 12-10b rule arriving by the ABSENCE door:** the live-region row read `moreInsideCard === false`, which is TRUE on a build with no detail node at all, so break 1 — the realistic revert, both lines back inside the card — left it **green**; it requires the node to EXIST now, and break 11 nests the block inside the live region (the "keep it visually together" tidy) as its own break. **A second was an unreachable CONTROL:** the first draft cleared the hours field to get an empty detail block, and `NumInput` carries `min={0.1}`, so `fill('0')` commits 0.1, the per-hour line reads `$60.00/hr` and the row **failed a correct build** — `hours > 0` can never be false on this sheet, so that clause is belt-and-braces against a future `min` and is deliberately claimed by no row (the 12-13b rule). Roster 76 → **77**, which costs two lines — `SECTIONS` and the full-run floor; read "1,312" until §77 moved the weekend suggestion next to the figure it is about 2026-12-15 — `weekendSuggestion` has read the START TIME since §68's clause K mirror (2026-12-11), and the one moment it had something NEW to say was the one moment she could not see it. Measured on an iPhone 13, on a Saturday with the hint live: it opens at `[328,372]` on screen, but STARTS' field sits at content **660** — below the 611 fold, because the hint's own 44px pushes it there, which is why §75's "STARTS is at 576 now, so this may be nothing" note was **wrong for exactly the day the hint applies to** — so focusing the field scrolls the sheet to **380** and clips the sentence away at viewport top **-52**, and typing `07:00` then CHANGES the recommendation (Weekend night → **Weekend day**, a real correction: 7 AM Saturday earns the day differential) entirely off screen while the pinned card she IS looking at still reads `+$864 gross · about +$673 take-home`. The blind eval of #257 said it in her words — *"the moment it fires I can't see it... I wish typing a start time just pinned the suggestion next to the figure I'm already staring at"*. The fix is §67's own mechanism applied to the hint: a single sticky footer holding the suggestion above the card, never two sticky siblings (both at `bottom:0` simply overlap — the later one covers the earlier). `.preview` **keeps its own `position:sticky`**, because a sticky box is clamped to its containing block and inside the wrapper it just sits at the footer's foot, so §67's eleven rows still read `sticky` off the node they were written against — row C asserts that identity rather than trusting it, and the break that makes the card `static` fails it alone. After: the strip holds `[479,523]` through open, focus (scroll 40, not 380) and the keystroke, and the changed sentence is on screen when it changes. Display only (Invariant 3): the strip is the same button calling the same `setType`, nothing is computed, and the extracted core is byte-identical. **The pinned node is INERT, and the blind eval is what bought that.** The first build moved the hint itself — one node, a real `<button>`, `pointer-events:auto` — and scored **6 against a predicted 7** because a pinned *control* over a scrolling column of controls **steals their taps whichever way you point it**, and every tap it steals here changes a pay type and a dollar figure. Measured at the scroll typing a start time leaves behind, and verified here rather than relayed: at **320×568** (first-gen SE, which §30 and §38 already test) the strip covered **Court, Call-back and Report pay** — `elementFromPoint` at each centre returned the strip, and the mis-tap moved `$864/$673` → `$882/$687` with nothing on screen saying why — and at **390×664** it covered **Charge and Preceptor**, while the unmodified build blocked **nothing** at either width. Making it inert is not a weakening: `pointer-events:none` hands those taps straight through, which is exactly the trade `.sheet .preview` already took and §67 measured as costing nothing. So the footer holds an `aria-hidden` echo that states the change (*"It's a Saturday and you start at 7:00 AM. Weekend day pays more."*) and carries **no "tap" wording**, because an inert strip that invites a tap is worse than silence; the one real control stays the `.wk-hint` button in flow, where a screen reader reaches it, nothing floats over it, and `shift_weekend_hint` keeps one call site. Both strings are built from the same `wkHint`, so they cannot disagree about the day, the time or the type. **Row L is the width sweep that bought this**, and break 3 restores the tappable strip verbatim and fails it at both widths with the right victims named. The first draft also had no `pointer-events` rule on the wrapper at all, which blocked four chips even on a **weekday** with no suggestion at all — #246's property broken by the fix for something else, caught by this section's own CONTROL row. One reading was checked before it was believed: STARTS ends up **under** the card at `[613,664]` while focused, and that is **pre-existing, not tonight's** — a Tuesday with no hint has the field at content 600 and `scrollH` 1,317 (§75's own figure) and behaves identically on the unmodified build, so it belongs to the pinned-card idea rather than to this one. Fifteen assertions, **eleven measured breaks**, every substantive row covered, two of them CONTROLS. One row was a finding about the assertion rather than the app: *"the control is reachable where it sits"* first read reachability off the post-keystroke state, where the sheet is scrolled to 380 and the in-flow button sits at `[-52,8]`, so `elementFromPoint` was being asked about a point outside the viewport and the row **failed a correct build** — it reads at the opening scroll now, which is the scroll the claim is about. **The full run also caught a figure that had been stale before tonight**: the roll-call's full-run floor read `SECTIONS.length === 75` under a label saying *"all 74 sections"*, so the number a reader sees and the number the row enforces had already drifted apart; both say 76 now; read "1,296" until §76 put the starter schedule's caveat on the FIGURE 2026-12-14b — measured on a paycheck holding four seeded shifts and two of hers, the hero read `Projected take-home $3,276 · 64 hrs · 6 shifts`, the "Where it goes" card read `Gross pay $4,208`, the "Your paycheck math" modal the same, and the only two occurrences of the word "example" on the page were in the banner at the top, which names the SCHEDULE and is dismissible on the `rough` branch. So §73 faded the seeded shifts on the calendar and §74 said above the fold what a fade means, and all of it stopped at the number she came for. **One sentence, built once in `App` and handed to all three surfaces** — row B asserts that IDENTITY rather than that each one says something, because a count that differs between the figure and its own breakdown is worse than no count. The load-bearing gate is the **pay period, never the blob**: `sampleShiftCount` drives the banner, the fade key and the legend and is right to, since the calendar really does hold faded marks, but it stays true while she pages to a paycheck holding none of the seeded fortnight — so `hasSampleShifts` passes every other row here and fails exactly the period control. The sentence is **derived, not a template with two numbers poured in**: all-seeded reads *"All 4 shifts here are examples"* and a lone one reads *"The only shift here is an example, not one you logged"*, and the single hardcoded shape fails exactly those two rows (`4 of these 4`, `1 of these 1 shifts are`). Display only (Invariant 3): counts of ROWS, not one expression moved, the extracted core byte-identical, and what this paycheck would be WITHOUT the examples is `periodPaycheck` on a filtered set, which is a displayed dollar figure and a dedicated session. It costs the hero **+23px** (227 → 250) and pushed nothing off the first screen — the same four blocks are above the fold either way, the pattern lab moving 629 → 652 against a 664 fold, measured in both directions. Sixteen assertions, **nine measured breaks**, every substantive row covered, two of them CONTROLS. Row H asserts the ORDER inside the card (under the number, above the chips) and deliberately **not** "above the fold", which the hero's own position forces and no break here could turn red — the 12-13b rule applied rather than re-learned. **The blind eval scored it 7 against a predicted 7 — the fourth exact prediction in seven nights — and then found the one question this suite had never asked of a string: can she READ it?** The clause took `var(--muted-2)`, the warm grey the cream cards use, and the hero is a **dark** card: measured here rather than relayed, that renders at **2.70:1** against the 4.5:1 AA floor, while the figure itself is 7.23:1 and even the quiet *Projected take-home* label is 5.15:1 — so the one sentence on the card that qualifies the number was the least legible text on it. Fixed the same night with the hero's **own** secondary ink (`#9A9DAB`, `.lbl`'s colour, 5.15:1) and pinned by **row A3**, which computes the ratio from the colours that actually render against the first ancestor with a real background. This is the **fourth** question an overlay or a caveat has to answer, after in-the-viewport, takes-the-tap and not-painted-over (12-09, 12-14): a token borrowed from the wrong colour family is invisible to every other kind of row here, and the two copies of this sentence sit on cards of opposite polarity. **And CI falsified a row of mine that this container called green** — row I first asserted that nothing left the first screen, measuring the pattern lab at 652 against a 664 fold, and the runner read **669**, because the sentence is 56 characters and fits one 12px line at 390px on one set of font metrics and wraps to two on another. The card had 35px of its top edge showing beforehand, so the stake is a sliver and the defect was the ROW: a verdict that is a coin flip on font metrics is not a guard. It asserts the clause's own **height budget** now (≤ 44px, the two lines its sentence needs), which survives both renderings and still goes red on break 7's `padding:30px 0` at 77px, with the fold figures carried in the message. Its other findings were filed rather than fixed: the sentence admits a COUNT and not an AMOUNT (clearing the sample took $4,558 → $1,252, so **73%** of the figure was the guess where "4 of 6" sounds like 67%), which is `periodPaycheck` on a filtered set and therefore wage core; and the FAB P1's **fifth** confirmation, the first whose victim is copy rather than a control — at 320×568 the clause's box `[42,532,278,566]` overlaps `BUTTON.fab` `[166,497,304,546]` and 5 of 11 points sampled along its first line return the button (`BACKLOG.md`); read "1,285" until §75 ordered the Add-a-shift sheet by how often she touches each control 2026-12-14 — measured, the sheet is 1,317px in a 611px window and the two sections a nurse touches on almost no shift sat ABOVE the three she sets on nearly every one: MINIMUM PAY (court / call-back / report) at rel **359** and MEAL BREAK at **443**, while HOURS was at 527 and the BONUS chips at **632/684**, below the fold. §69 put those chips where they are on purpose and its row E refuses the other variant — lifting BONUS up beside SHIFT TYPE costs the HOURS chips their place, and a wrong `hours` misprices the WHOLE shift where a missing charge differential is ~5% of it — so the ground was bought by moving the RARE sections DOWN instead, which §69's own comment had filed and declined to take. After: HOURS **359**, BONUS **440** (chips 464/516, all four on screen *and* all four hit-tested reachable behind the pinned money card), STARTS 744 → **576** with its field at 600, inside the opening window. `scrollHeight` is **1,317 either way**, because a reorder moves nodes rather than adding any — so the zero-height claim is kept in the comment rather than as a row, since moving blocks inside one column cannot change the column's height and no edit here could turn such a row red (the 12-13 tautology, caught by asking). Display only (Invariant 3): not one expression moved and the extracted core is byte-identical. **The one byte of COPY a pure reorder had to change** is MINIMUM PAY's own hint, which read *"Log the hours you actually worked below"* about a HOURS section now above it — asserted off the rendered DOM, never grepped. Eleven assertions, **eight measured breaks**, every substantive row covered: break 2 is the one proving BOTH sections had to move (move only MINIMUM PAY and the second BONUS row lands at 600, off screen) and break 7 is what earns the hit-test row (`pointer-events:auto` on the card leaves all four chips visible and none of them tappable). **One run was a finding about the SUITE, and it arrived through a door no break of this section opens:** the row asserting *"the HOURS chips did not pay for this"* cannot be turned red by any edit here — HOURS now carries 168px of slack — and neither can **§69 row E, the row that REFUSED this very trade**, which stays GREEN under break 3 (BONUS lifted to the top leaves HOURS at 495, on screen). Tonight's build retired a NEIGHBOURING section's guard rather than its own, and the only thing that showed it was running §69 under §75's break; the row was deleted with its figures kept in the comment, and §69's comment now records which row holds the order. **The FULL run caught one more, which the narrowed run could not:** §70's control pins the BONUS row at an exact pixel on purpose — *"it is the exact pixel a taller chip would spend"* — so the reorder failed it at 464 against a pinned 632, and it is re-based rather than loosened, because the property it guards is still worth an equality. **The blind eval scored it 5 against a predicted 7 — the second-worst gap so far — and it was right for a reason every assertion in this repo was blind to.** It said the bet's sentence is false on screen, and it is: the pinned money card occupies viewport **539–640** of a 664px screen, so BONUS row 1 (517–561) is clipped and row 2 (569–613) sits **entirely behind it**. Verified here rather than relayed. **Three assertions said otherwise and all three were right about what they measured** — the box is inside the viewport (`onScreen`), the tap reaches the chip (`elementFromPoint`, which passes *because* `.sheet .preview` is `pointer-events:none`, #246), and §67 row H reports nothing blocked. Not one of them asks whether she can **read** it, and that blindness is **older than this build**: before the reorder the HOURS chips sat at **604–649**, fully behind the card, while §69 row E called them "on screen" for four nights. So the build lifted the worst-covered control out of the dead zone (436–481, clear) and moved the second-worst into it. Closed by **row A2**, which compares each chip's rect to the **card's** and is falsifiable in both directions: revert the order and HOURS reads `under [true,true,true,true]`, or leave the order alone and grow the card three lines and A2 fails **alone** — one line is not enough, because the card's top goes 539 → 513 while HOURS ends at 481, which is why break 8 failed **zero** rows on its first measurement. **The rest of the gap is not reachable by ordering, and that was measured rather than argued:** above the card there are 486px of sheet, a weekend day's SHIFT TYPE block plus its hint consumes 302, and the two chip blocks need 211 together, so exactly one of them fits — moving BONUS up swaps the victim precisely as §69 row E says (HOURS → 632–677, behind the card). Filed as the pool's new top idea with the eval's second finding, which shares its root cause: a real tap at (107,599), visually inside the card on the take-home line, moved +$864/+$673 → **+$900/+$701**, because the finger passed through to the hidden Charge chip — *"I was tapping the number to see more about it and it edited the shift instead."* Its third finding is the FAB P1's **third** independent confirmation, with a victim that is not a cell: the **Year** toggle returns `BUTTON.fab` at its centre, so it cannot be tapped at all (`BACKLOG.md`). Roster 73 → **74**, which costs two lines — `SECTIONS` and the full-run floor; read "1,273" until §74 told her what an example LOOKS like before she met one 2026-12-13b — measured on an iPhone 13, the estimate banner that asks her to *"clear them once your real ones are in"* sits at **167-328** with the fold at 664, the only line that decodes §73's fade (its legend line) sits at **1287**, and **not one faded cell is on screen with the banner** — `.cell.sample` in the viewport at scroll 0 is zero, because the calendar starts at 850. So the surface that tells her to clear the sample was the one surface that never said WHICH, and the blind eval of #264 read grey-vs-green as past-vs-future *"for my whole first scroll"*, which is the common convention an unexplained fade invites. One clause in copy that already exists, carrying **the faded mark itself**, because "what do they look like" is answered by something she can match rather than by an adjective. **The idea's own framing was corrected by the measurement**: it claimed the legend was "~1,325px down a 2,250px page", but the legend sits **83px under the grid** — the gap is banner-to-legend, not grid-to-legend, so the fix is a clause above the fold and never a second legend. Gated on seeded **SHIFTS**, not on faded **DAYS**, which is the design call and the one break 8 exists for: when every seeded shift shares its day with one she logged, `.cell.sample` is **zero** and only the per-glyph fade remains — the sentence is still true, so it must still show, and the plausible "be more accurate" edit fails exactly that row. Also gated on month view, because year view paints no cells at all and the clause would describe a screen she is not looking at (the trap `docs/nightly/ideas.md`'s year-view idea names, met on the way past rather than left for it). Display only (Invariant 3): nothing is computed, the clause reads `hasSampleShifts` — a count that already drove the legend line and the confirm — and the extracted core is byte-identical. **It costs the banner 44px** (161 → 205, docH 1904 → 1948) and pushed **nothing** off the fold: the same five things are above it before and after. Eleven assertions, **nine measured breaks**, every row covered, three of them CONTROLS. **One run was a finding about an assertion rather than about the app, and it is the 12-13 rule arriving one night later by its own door**: row B first asserted `keyBottom <= vh`, and **no break could turn that half red** — the clause is above the fold because the *banner* is, which is nothing this clause does, so every break either left it above the fold or removed it entirely. Caught by asking, not by a run; the row asserts the **order** now (it ends at 302, the calendar starts at 850, the legend at 1331) and the fold figures ride in the message. **A second was the same shape in a CONTROL**: the no-sample seed first omitted `estimateMode`, so the whole banner was absent — the banner's own condition is `(estimateMode || hasSampleShifts)` — and the control passed because there was no banner, which could never catch a clause wrongly ungated *inside* a rendered one; it carries `estimateMode:'rough'` now and reads `btns ["Sharpen it","Got it"]`. **The blind eval scored it 7 against a predicted 6 and then said what was missing in one sentence, and both halves shipped the same night.** (a) It gave her the **rule** and never the **answer**: she could look for faded marks but could not confirm she had found them all, and the only place the number appeared was inside a dialog headed *"Clear the sample?"* — a destructive-looking prompt is not where you go to learn a count. The banner names it now, from the **same `sampleShiftCount` the confirm uses**, so what she reads and what gets deleted cannot diverge; row J asserts that identity rather than merely that a number is present, and row H reads the count on a **mixed** seed (2 seeded beside 2 of hers), which is what makes it derived — a hardcoded literal reads 3 and the likelier wrong-variable edit, `shiftCount`, reads 4, while row J's own seed cannot tell the three apart. (b) §73's legend said *"Faded **days** are examples"*, and the eval called that **flatly wrong** on a mixed day: the fade is per glyph, so a day holding one example beside one of hers is not faded while still holding an example — §74 row H is the measurement (0 faded cells, 2 faded glyphs). It reads *"Faded **marks**"* now, the same word the banner uses, and §73's two legend rows moved with it. Four further breaks measured, and **re-running all nine earlier ones caught one that had silently stopped applying** when the copy changed — it was failing zero rows until it was repointed, the 12-10b rule paying for itself. Its other findings were filed rather than fixed: the paycheck card never says four of its six shifts are examples (`ideas.md`, its strongest point and the one that touches Nia's own goal), and the FAB P1 was **independently re-confirmed with a SECOND coverer** — 16 of 47 visible cells failed a centre hit test, covered by `BUTTON.fab` *and* `DIV.disclaimer`, so a bottom-padding fix sized only to the FAB would leave the disclaimer row covered (`BACKLOG.md`). Roster 72 → **73**, which costs two lines — `SECTIONS` and the full-run floor; read "1,253" until §73 gave the starter schedule a way to SAY it is a starter schedule 2026-12-13 — measured, a seeded day and a day she logged herself rendered **byte-identically**: same `cell has` class, same `~$673`, same `rgb(11,93,60)` amount, same glyph opacity, same aria-label shape — while the banner directly above them said *"clear them once your real ones are in"*. So the one thing the app asks her to do was the one thing the screen could not help her do, and the persona report that filed it (2026-12-09) put both halves in one sentence: she neither trusts the schedule nor dares clear it. `SAMPLE_PATTERN_ID` has been on every seeded shift since sample mode shipped and was read by **nothing** in `Calendar`. Four surfaces, one claim: an all-seeded day fades, the legend says what the fade means, the day sheet tags the seeded **rows**, and the clear-the-sample confirm names the count — so she can count the faded days and see the two agree before she taps. **`every`, not `some`, is the load-bearing choice**: a day holding her own shift beside a seeded one is NOT an example day, and the per-row tag is the only surface that can split it — the obvious `some` implementation passes the headline row and the control beside it and fails exactly the mixed-day row. Underneath it is a trap worth the guard: **`[].every()` is `true`**, so without `hasShift &&` every blank day in the month marks itself as an example, which break 10 measured (the whole grid faded, 30-odd cells). Display only (Invariant 3) — nothing is computed, `patternId` was already stored, `sampleShiftCount` counts rows rather than money, and the row that holds it re-reads the amount TEXT on a faded cell and requires it unchanged; the extracted core is byte-identical. **It costs ZERO height**, measured at 46x46 both ways because the mark only restyles nodes the cell already renders — the 12-10 rule applied rather than re-learned — and the fade is deliberately **not** a dashed border, because `.cell.empty` already owns dashed for out-of-month days and one treatment carrying two meanings is worse than no treatment. **The blind eval scored it 7 against a predicted 7 — the third exact prediction in six nights — and then overturned a design call this build had argued for.** `every` over `some` is right as far as it goes, and two CONTROLS hold it; what it missed is that two states are not enough. A day holding one seeded shift beside one she logged then rendered **identically to a day that is entirely hers** — bold money-green amount, neither glyph faded, aria `2 shifts` — and that is precisely the day where *"is this one mine?"* is hard to answer. Marking the whole cell would have been the opposite lie, since her real shift is not an example. So the fade is **per GLYPH**, which the markers already were (one shift, one glyph), and the AMOUNT is muted only when every shift on the day is seeded, because a mixed day really does hold money she earned: three honest states instead of two, plus an aria clause (`2 shifts, 1 of them an example`) that a fade can never give a screen reader. Fixed the same night in #265, and the break that restores the per-cell behaviour verbatim fails exactly the mixed-day row and the control beside it — while the break that fades only the FIRST glyph fails the control and not the mixed-day row, which is why that control exists. Same shape as the 12-12 reversal: a rule generalised correctly, then applied as if it were the whole question. **The eval also found a real PRE-EXISTING P1, verified here rather than relayed:** the `+ Log a shift` FAB sits over the calendar grid at `x 235–374, y 593–642`, and hit-testing the centre of all **59** visible cells returns `BUTTON.fab` for **three** of them and `DIV.whatif` for a fourth — so a real finger on those days opens the sheet headed with **today**, and a 12-hour shift lands in the wrong pay period with nothing on screen disagreeing. Third instance of the 12-09 hit-test rule and the first that writes data rather than hiding a control; `BACKLOG.md` → P1. Twenty assertions, **seventeen measured breaks**, every row covered, five of them CONTROLS that must stay green. **One run was a finding about the suite rather than the app, and it is the 12-12 lesson arriving one surface over:** the row asserting the zero-height claim on the CALENDAR was a tautology and was deleted for it — `.cell` is `aspect-ratio:1/1` inside a fixed 7-column grid, so two cells in one grid have equal width and therefore equal height **by construction**, whatever either holds, and no possible edit turns it red. The measurement is kept in the comment and the claim was moved to where it CAN fail: the day-sheet row, where the tag shares a `flex-wrap` line with the description, and break 12 (a tag four words longer) reflows it to `[69,45]`. A second row needed the same test from the other end — the control asserting her own day is **not** marked was failed by none of the first ten breaks, so break 11 (mark any day that has a shift, the plausible wrong implementation) was added to prove a control something can turn red is a control at all. Roster 71 → **72**, which costs two lines — `SECTIONS` and the full-run floor; read "1,246" until §72 made the shift ROW ITSELF the correction 2026-12-12b — measured, the row's description was a dead **233x41px** span (`elementFromPoint` at its centre returned a plain `SPAN`) beside a **40x44px** `Edit`, so the region a thumb reaches for first was **5.4x the AREA** of the only working target and did nothing, with `cursor:auto` for a cue; the blind eval of #259 found it unprompted — *"I tapped the shift row itself first and nothing happened at all. Twenty years of charting on a phone says the whole row should open it."* The `Edit` button **stays, and stays the accessible control** — a `role="button"` wrapper around a row already holding two real buttons is worse ARIA, not better — so the row tap is a pointer convenience and the keyboard path is unchanged. **Row taps stand down while she is correcting a row**, and that gate is about her data rather than tidiness: re-tapping the row she is already editing reloads the stored values over her pending change, and the sheet looks **IDENTICAL** before and after — same heading, same marked row, same `Save changes` — so the loss is invisible, which is the direction row O was reversed for the night before. The add-draft case is deliberately **not** gated, because it is loud (heading, row border and primary button all change at once) and only unsaved keystrokes are at stake. `stopPropagation` on `Remove` is **load-bearing**: without it the tap bubbles to the row, `startEdit` runs on the shift just deleted, the draft is silently pre-filled with it, `draftIsPristine` goes false, `commitDraft` flips true — and the next tap on the primary button writes the deleted shift back as a **brand-new row carrying no `icsUid` and no `templateId`**, while `forgetRemovedIcsUids` has already put the uid in `icsIgnored`, so the feed stops tracking it for good. Display only (Invariant 3): it is the same `startEdit` the button calls, reached from a bigger target, and the extracted core is byte-identical. **The scroll half of the idea was measured and DECLINED** — with QUICK ADD stepping aside, Edit lifts the sheet 84px and `HOURS` lands at rel 636 against a 611px fold, **25px** below it rather than the 102px the idea claimed, with `SHIFT TYPE` at 196 and the money card already pinned at the foot, so an auto-scroll would move the view off the row she just tapped to win 25px. **And the blind eval of that build scored it 3 against a predicted 7, by far the worst gap so far, reporting a data-loss bug as live — the useful work was separating its three claims before believing OR dismissing it.** Its stated MECHANISM is wrong: it said closing with the X leaves the edit live, but `dismiss` calls `onClose()`, which unmounts the sheet, and the next day opens clean on both builds. Its FINDING is real: `AddShiftSheet` carried **no `key`**, and `list` is seeded `useState(existing.map(...))`, so a `sheetDate` change straight from one day to another reuses the instance and carries the whole sheet state across — day A's `list`, its draft, and since #259 its `editingId` — and the save then writes day A's shifts onto day B, which comes back as a single clone of day A's row with **the same `id` and the same `icsUid` on two days at once**; in that state `Remove` also drops a row it is not labelled with. Its REACHABILITY is nil, measured rather than argued: with the sheet open **all 436 calendar cells are offscreen or covered** by the scrim or the sheet, the FAB and both `+ Log a shift` buttons are covered, and `body` is `overflow:hidden`, so not one of the six `openSheet` call sites can be tapped — the eval reached it with a programmatic click straight past the scrim, the *"a selector click succeeds where a finger misses"* caveat its own brief carried. And it **predates tonight**: it reproduces identically on the deploy-branch tip through the `Edit` button, and the root cause is older than the edit feature. So no alarm was raised, and it was fixed anyway with one attribute — **`key={sheetDate}`**, which closes the whole class (list, draft, note, day events, `editingId`) rather than one symptom, because the cost of waiting is that the seventh entry point to this sheet makes it live. Seven assertions, **six measured breaks**, every row covered — **and two of the five row-tap breaks found faults in the ASSERTIONS rather than in the app, both the same family.** The `Remove` row first asserted the obvious thing, that removing does not leave the sheet in edit mode, and was **unfalsifiable**: `startEdit` does run, but `editing` resolves through `list.find`, which no longer holds the shift, so the heading, the marked row and `Cancel edit` all read exactly as on a correct build and the break failed **ZERO** rows; it drives the save and reads the **blob** now. The INERT row made its pending change with `fill()` on the hours field and was unfalsifiable for a deeper reason — `NumInput` renders `focused ? raw : value`, so a filled-but-unblurred field **displays** the typed string while `hours` is still the committed 12, and the row read `'8'` whether the gate was there or not. That is §69's trap one layer down — there the event never reached React, here it reaches React and parks in the field's own local state — and the **third** time this family has cost a measurement; a chip commits immediately, which is what every other row in the section already used; read "1,225" until §72 gave a logged shift a way to be CORRECTED 2026-12-12 — measured, the saved row read `7:00 PM · Night ×12h  Charge +$3/hr` and carried exactly ONE button, `Remove`, so fixing a mis-tap meant deleting the shift and retyping all four taps, and that re-entry is lossy in two ways nothing told her about: the hand-typed replacement carries no `start`, and the delete runs `forgetRemovedIcsUids`, which writes the shift's `icsUid` into `icsIgnored` — so the feed stops tracking it for good and a later move, retime or cancellation in NurseGrid never reaches her while her copy keeps being priced. Courtney reported the symptom 2026-10-14; two persona passes and the blind eval of #250 re-found the ask independently, the last unprompted. **The decision that makes it safe is that the row STAYS in `list` while she edits** — pulling it into the draft would mean a scrim-dismiss, a back gesture or a flat battery silently deletes a shift she only meant to fix, and would route it through the very removal path this exists to avoid; nothing is written until she taps Save changes, which row I holds by reading the STORED blob mid-edit. The headline row is that a save keeps the row's `id` and `icsUid` and leaves `icsIgnored` **empty**. Two further clauses are the rest of the merge: a field she CLEARS really goes (the obvious `{...orig, ...draftShift()}` passes every other row and fails this one, because `draftShift()` OMITS `start` rather than setting it), and a field the draft does not own (`templateId`, and whatever a later version adds) survives — so the merge deletes the ten fields the controls own and overlays the draft, rather than spreading over the row. An edit gets its own two exits (`Save changes` / `Cancel edit`) and QUICK ADD steps aside, because both of the other ADD affordances are one tap from staging a duplicate of the shift she is fixing — the 24-paid-hours trap §68 already measured once. Display only (Invariant 3): `.preview` is the existing card pricing the existing draft and the only change to it is the three words above the number, which stop claiming she is *adding* a shift she already has; the extracted core is byte-identical. **Twenty-eight** assertions, **twenty-four measured breaks**, every row covered — seventeen rows and fourteen breaks shipped in #259, five more of each when the ROW became the target on 12-12b and two more rows plus one break for the cross-day guard the same night, and the rest are the blind eval's findings fixed the same night. **The blind eval scored the first build 6/10 against a predicted 8 and found three things, two real and one in the dangerous direction.** (a) **Closing the sheet COMMITTED a pending correction.** The first build did that deliberately, reasoning that `dismiss` exists to avoid silently dropping what she set — and it is wrong twice over: `Cancel edit` is sitting in the sheet, which is exactly what makes the X and the scrim read as a cancel, and ADD mode *discards* its draft on dismiss, so committing only while EDITING is an asymmetry nobody can predict. The costs are not symmetric either — a dropped correction is one re-tap, a committed one rewrites a saved shift and a paycheck figure with no tap that said so, which is the hard line about her data. Reversed, and the row that asserted the old behaviour is inverted. (b) **Remove on the row she was correcting RESURRECTED it**: the loaded values stayed in the draft, so `draftIsPristine` was false on an emptied day, `commitDraft` flipped back to true, and the primary button wrote the deleted shift back with a new id — an accidental undelete this build introduced, fixed by resetting the draft with the flag. (c) The sheet stayed headed *Add a shift* while editing, so at the top of a 1,426px sheet the only signals were small green text and two buttons at the foot; the heading and the accessible name move with the mode now, and a landed correction says *Shift updated.* — it used to close back to today, three months from a September shift, with nothing to say it had worked. A fourth finding, raw slugs like `weekend-night` in the row, was checked and is **an artefact of the eval's own seed**: the real keys are `weekend-eve`/`base`/`bonus-incentive`, so `|| s.shiftType` was correctly falling back for keys that do not exist. **One run was a finding about the suite rather than the app**: a row asserting the 12-10 fold trade was **unfalsifiable and was deleted for it** — MINIMUM PAY sits 58px above the fold, so the above-fold count survives every realistic edit here, measured at rowH 70 (the controls stacked in a column, which the -14px margins collapse to +1px), 69 (a styled button, a longer label) and even 118 (a 90px minimum), while `nowrap` simply reflows to 45px with nothing clipped and no overflow on either build. The measurement it was making is kept in the comment — the row costs 24px, 7px at 320px, and the same five labels sit above the fold either way — and the geometry that CAN fail is the hit test on the `Edit` target, which `.linklike`'s zero padding would otherwise leave at ~16px next to a destructive button. Roster 70 → **71**; read "1,212" until §68 learned to read the START time 2026-12-11 — `firstActiveShiftType` lights `Night` on every sheet and never sees the clock, so a Saturday with a **7:00 AM** start was offered `Weekend night` at +$16.50/hr for a shift that earns `Weekend day` at +$11.50: $5/hr too generous, measured. That is clause **K's mirror** — K refuses a counterpart that pays LESS because it costs her money; this one cost her the NUMBER, by promising a differential the shift does not earn and letting the real check disagree. The start hour is read through **`inferShiftType`**, the rule the .ics import classifier and the rotation painter already use (>=19 or <5 is a night), so the hint now agrees with every other day-aware surface instead of disagreeing with all of them; no new threshold is invented, and the break that writes a fresh `hh>=18` fails **exactly** the 18:59 boundary row. A missing, null, unparseable or out-of-range start falls back to the map, which is the behaviour the hint shipped with and is what every pre-existing row in this section depends on. The sentence names the clock **only when the start is what chose the chip** — *"It's a Saturday and you start at 7:00 AM."* — because offering `Weekend day` while `Night` is lit reads like a downgrade until she sees the reason, and an extra clause that explains nothing is noise: the break that always names it fails exactly the AGREES control, which is also the row that stops the fix being a swapped map. Display only (Invariant 3): typing a start reprices NOTHING, the extracted core is byte-identical, and the row that holds it compares the pinned `.preview` figure before and after the keystroke — the break that calls `setType` from the time input's own `onChange`, which is the wage-core direction, fails exactly that row and the one above it. Thirteen assertions, **nine measured breaks**. **One run was a finding about the suite rather than the app, and it is the third instance of the same masking:** the break that lets a start pick a chip for an UNKNOWABLE lit type failed **ZERO** rows, because at the default +$20 Holiday every weekend chip pays less than it and the pays-more clause refused it first — exactly what `satHolidayCheap` was added for in the first build. Two cheap probes hold it now, so the lesson is the pattern and not either instance. Roster unchanged at 70; read "1,193" until §71 put the one thing the SHIFT DIFFERENTIALS rows cannot show into words 2026-12-11 — `hourlyRateCents` takes exactly ONE `diff`, so a shift is priced at one row and never at two added together, and a paystub lists night and weekend as separate lines, so the mistake is to type them as two rows and expect a Saturday night to pay both. Measured before: the section carried **no copy at all**, while OVERTIME directly below it carried three hints and PAY ITEMS above it carried one. The note states the rule and then shows it in her own setup — *"A Weekend night shift pays +$16.50/hr on its own, not Night plus Weekend day"* — from the names she typed and the `amount`/`type` she stored, through `diffRateLabel`. Display only (Invariant 3): nothing is computed, `diffCombo` sits in the `Settings` component rather than in a core region, the extracted core is byte-identical, and the row that holds that is not the comment but a re-render of the identical differentials against **DOUBLE** the base rate requiring byte-identical text — the break that appends *"That is about $744 on a 12-hour shift"*, which is the wage-core-creep direction, fails **exactly** that row and nothing else. The example is withheld when the combined row is switched off, because it would then describe a setup she does not have. **The blind eval of that first build found the sentence HALF TRUE and the other half shipped the same night**: the rule holds for these rows and is false of the per-hour add-ons, because `shiftGrossCents` adds `perHrCents` **on top of** `hourlyRateCents` — so `night-shift-nadia`, whose own pay is *"stacks night + weekend + charge"*, read a flat "never two added together" with no way to tell which two of her three stub lines to combine (measured in the eval: $62 + $9.25 + $3 reaching one gross together). The note now names the add-ons and says they DO stack, **derived from `BONUS_LABEL`** rather than typed out, so a fourth one cannot leave the sentence naming three of four — the break that hardcodes two of the three fails exactly that row. Nineteen assertions, **fifteen measured breaks**, every row covered. **One run was a finding about the suite rather than the app**, and it is the 12-09b trap arriving by a new door: the switched-off CONTROL was seeded `{active:false}` alone, so `sanitizeData` coerced the missing `amount` to **0**, `diffRateLabel` returned `base rate`, and the example was absent because it was unprintable rather than because the guard held — with both `active` checks deleted the section still read **40/0**. The seed carries `name`/`amount`/`type` now, so `active` is the only field that differs from the default. Roster 69 → **70**, which costs two lines — `SECTIONS` and the full-run floor, and the floor is what the full run caught (1,206/1) after a narrowed run read 40/0; read "1,176" until §70 gave each shift-type chip its own rate 2026-12-10 — the chips were the only rate-bearing control in the Add-a-shift sheet that did not name its rate, while OVERTIME one section below has said `pays 1.5× the hourly rate` since session 3 and BONUS two below said `Charge +$3/hr` as of the night before; on today's defaults the gap between them is the largest on the sheet (+$10.00/hr Night against +$16.50/hr Weekend night) and her only route to those numbers was Settings. Display only: `diffRateLabel` prints the `amount` and `type` she stored, sits outside the `differentials` core region and the extracted core is byte-identical — two rows hold that rather than the comment, one rendering an 8% differential and one re-rendering the same differentials against DOUBLE the base rate and requiring identical text. **It cost ZERO height**, which is the 12-10 rule applied rather than re-learned: `.chip-sel` wrapped 22px of padding around one 13px line under a `min-height:44px` already doing the work, so the second line came out of slack — scrollHeight 1,317 before and after, every section label at the identical rel, chips 44px both ways, HOURS still at 551, the BONUS chips §69 lifted still at 632. At 320px four of the six chips already wrapped their NAME, and the rate line costs them 4px each (1,359 → 1,368), recorded rather than asserted. Fourteen assertions, **ten measured breaks**; the sharpest is the label turned into a COMPUTED `base + differential` figure, which is the wage-core-creep direction and fails four rows. **Two runs were findings about the suite rather than the app**: the tap row's first draft clicked the BUTTON, so the break that puts `onClick={e=>e.stopPropagation()}` on the text wrapper left the section at **43/0** — a finger lands on the text, so the tap is on the `.sub` line now; and the multiplier break reported 0 red twice before it was real, because the patch had silently not applied, which is the rule `tests/core.test.mjs`'s mutation band already encodes. §68's three lit-chip readers now take the chip's FIRST line, which keeps them exact equalities on the NAME rather than widening them to a substring test; two of the three were missed on the first pass and the full suite is what said so. Roster 68 → **69**; read "1,159" until §69 replaced the Add-a-shift sheet’s last native wheel with a chip row 2026-12-10 — measured, the sheet held exactly **one** `<select>`, and it was `BONUS` (charge, preceptor, on-call: the per-hour add-ons a charge nurse sets on every shift) at rel **699** in a **611px** scroll window, 88px past the bottom and below STARTS — so the one control she could not see was also the only one costing three interactions instead of one, and the only one whose three rates were invisible until opened. `BONUS_LABEL` already carries them, so the chips print its bytes verbatim and nothing here computes a figure (Invariant 3); `BONUS_CHIPS` sits deliberately **outside** the `differentials` core region and the extracted core is byte-identical. **The placement was measured, not chosen, and row E is what holds it**: the block costs 136px, so beside SHIFT TYPE — which is how the idea was written, and reads better — it puts BONUS on screen at 275 and pushes the **HOURS** chips from 551 to **687**, below the fold. Both defaults are right for most nurses and wrong for some (12 hours, no bonus), but a wrong `hours` misprices the WHOLE shift (12 against 8 is 33% off) where a missing charge differential is ~5% of it, and HOURS is on screen **today** — that is a regression bought with an improvement, so it was refused. After HOURS nothing visible today leaves the screen and BONUS comes 91px closer (699 → 608, its chips at 632); the break that takes the other variant fails **exactly** row E and nothing else. Seventeen assertions, **ten measured breaks**, every row covered by at least one. Two rows were wrong on the first measurement and the second is the one worth keeping: a geometry read taken the moment `.preview` exists is **40px low**, because `.sheet` is `animation: up .26s` from `translateY(40px)`, so row E failed on a correct build until it waited (§68’s `readDay` waits for the same reason) — and the custom-amount row was **unfalsifiable**, because `i.value='75'` plus a hand-dispatched `input` event never reaches `onCommit` (React caches the last value it saw), so the break that drops `setCustomBonus('')` passed it **42/0**. It uses `fill()` now and carries a FLOOR row asserting the amount really commits, which is what makes the clear a claim that can fail. The save row also first matched `/^(Save|Add)\b/` and clicked **“Save as template”**, the first button in DOM order, so it saved nothing and read an empty blob; it targets `.btn-primary` now and waits past the 500ms save debounce. Roster 67 → **68**, which costs two lines — `SECTIONS` and the full-run floor; read "1,128" until §68 taught the Add-a-shift sheet that it is a weekend 2026-12-09 — `firstActiveShiftType` prefers 'night' and never sees the date, so the one surface handed a SPECIFIC day was the only day-aware surface that was day-blind: measured, Sat Sep 5 and Tue Sep 1 both opened lit on `Night` with an identical `+$864 gross · about +$673 take-home`, while that Saturday's `Weekend night` is `+$942` / `+$733`, so the figure the sheet exists to produce was $60 light on every weekend shift — and §67 had just pinned that figure to the screen one commit earlier, which makes a wrong one more visible rather than less. Every other day-aware surface already knew: `patternCellShiftType` maps a weekend night to weekend-eve and `inferShiftType` does the same for the .ics import. Shipped as a tappable hint and **never a new default**, which is a hard line and not a preference — re-seeding the draft moves a displayed figure before she touches anything and `firstActiveShiftType` is named in Invariant 3, so the tap is hers and runs the same `setType` the chip runs. **Thirty** assertions in two independent halves, and the split is FORCED rather than chosen: `applyData` rebuilds differentials as `{...DIFF_DEFAULTS}`, so key order is always the defaults' order and `firstActiveShiftType` returns the first ACTIVE key — which means any seed that lights Holiday has already had to switch both weekend types off, and a break widening the counterpart map to a default of `weekend-day` therefore **passed the seeded sheet row 41/0** because the `active` check masked it. So part A drives `weekendSuggestion` directly and part B proves it is wired. **SIX reasons to stay silent, each with its own measured break**, and three of them were bought by the blind eval, which scored the first build **6/10** and is why this section has thirty rows rather than twenty-four: no knowable counterpart (Holiday, Bonus incentive and a differential she made herself get NOTHING, because guessing "Holiday, but weekend" is worse than silence); a weekend type already lit, which is also what retires the hint, so there is no dismissal key and no "stop asking" to get wrong; `active:false`, which means "don't offer me this" and this is an offer; **a counterpart that does not pay MORE** — `active` only says she is willing to be offered the chip, and on a unit where Night is +$20 and Weekend night is +$5, her numbers to type, the first build offered her a **$140 LOSS** on a 12h Saturday, measured, so two stored numbers of the same `type` are compared with nothing priced (two different kinds are not comparable and the honest answer is silence, which keeps this out of wage core); **a day that already holds a shift**, where the tap re-types the blank DRAFT, her saved row keeps its own type, and the only route is "+ Add to this day", which stages a SECOND shift — 24 paid hours on one Saturday, measured, and there is no in-place row edit yet; and **a day she marked off**. What is deliberately NOT a reason is *she has already picked a type*: the first build gated on exactly that, and it cost the case worth most — picking `Day (regular)` on a Sunday is a choice about day vs night, not weekday vs weekend, and is precisely when she is leaving the differential on the table (+$579 against +$687 for Weekend day, with the hint gone). The date is split-and-built, never `new Date(dateKey)`, and §68's context pins America/New_York for it: an ISO date-only string is UTC midnight per ECMA-262, so that break reads Saturday as Friday here and is **invisible on a UTC runner**. THIRTEEN measured breaks and TWO GREENS; three rows were corrected by the first measurement — break 1 ABORTED after one FAIL on a 30s locator timeout (§50/§51 again, so the tap is swallowed through a `.count()` guard), the hit-test row read `reachable` bare, which is `undefined` when the hint is gone, so §58's condition guard rightly called it a row that can never pass, and the existing-shift CONTROL first seeded `shifts` as an ARRAY of `{dateKey}` objects and **passed for the wrong reason**, because the app keys `shifts` by dateKey. A break was also **dropped rather than kept as decoration**: removing the hint's own `setTypePicked(true)` changed nothing even in the first build, because the lit type becomes a weekend type and the sibling clause retires the hint by itself — that flag is gone now, and the sibling clause was always what did the work. Roster 66 → **67**; read "1,117" until §67 pinned the take-home figure she is deciding on to the screen 2026-12-09 — `.preview` is the one number the Add-a-shift sheet exists to produce and it opened at top 843 in a 664px viewport, 179px BELOW the fold, so tapping a shift-type chip moved it +$673 → +$733 with the visible half of the screen pixel-identical apart from the chip tint; the line even promises "compare pickups at a glance" from a position that cannot be glanced at. Sticky-bottom pins it while its own slot is off-screen and RELEASES it at the foot, which is why two of the nine rows are CONTROLS: an unscoped `.preview{position:sticky}` is the naive repair and is green on every other row while it also moves the pattern lab's apply preview, and a bar that never releases covers the primary button. Display only (Invariant 3) and ONE node, because the wage rows above read `.sheet .preview .v`. Six measured breaks; three rows were rewritten or added late because the first measurement disagreed with them — row D read `visible` alone and PASSED the unfixed build, since by 300px of scroll the old static node had risen into view by itself, and the first break for row E was `position:fixed`, which does not construct a permanent bar at all because `.sheet` carries `backdrop-filter` and becomes the containing block. The third is the one worth keeping: the **blind eval of this very build** found a thumb on the `8h` chip landing on the money card, and a hit test then measured **six** on-screen controls unreachable behind it — the meal-break toggle, all four HOURS chips and the hours field — while all nine assertions above stayed green. `pointer-events:none` is load-bearing for that and the card holds no control, so every tap and scroll gesture passes through; row H is hit-tested with `elementFromPoint` rather than read off the CSS. Roster 65 → **66**; read "1,097" until §66 gave the hidden calendar entries a way back 2026-12-08 — `icsIgnored` had FOUR writers and no reader: the import stepper's two "not a shift" answers, the long-review sheet's per-row dismissal and `forgetRemovedIcsUids` all add uids, and nothing but `clearAll` ever removed one, so `icsPlanFromExisting` dropped them from every future plan permanently. The case that makes it a defect and not a tidiness item: the day sheet has no in-place row edit, so correcting a mis-coded synced shift means Remove + re-add by hand, and her hand-typed copy carries no `icsUid` — the feed's version can then move, change length or be cancelled with none of it reaching her, while her copy keeps being priced. A count and not a list **by construction**: the set is `{uid:true}` and nothing else, no title (Invariant 13) and no date, so the only surface that could name them is the import stepper, which is exactly the surface they never reach. **Twenty** assertions, **nine measured breaks**, two CONTROLS (an empty set must render NOTHING, or a row that always shows passes every copy row above it; and one entry must read the singular). The section has two independent halves because the cheap half cannot make the real claim — part A reads the row off the DOM and the clear off the **persisted blob**, while **part B drives the real sync handlers twice** and asserts the same feed event is suppressed before the tap (`up_to_date`, stepper shut) and reaches the stepper after it (`changes`, sheet open); the break that neuters the restore to a no-op fails the blob row **and both part-B rows**, which is what keeps part B from being decorative. Sharpest break is the **placement**: the row sits in Settings → DATA rather than under CALENDAR SYNC because that section is gated on `user` and a nurse who imported an .ics FILE while signed out can fill the set with no feed and no account — move it under that gate and twelve part-A rows go red while **all four** part-B rows stay green. §50/§51's lesson adopted rather than re-learned: the restore tap is swallowed through a `.count()` guard, so the break that deletes the button fails fifteen rows instead of aborting on a 30s timeout — it aborted after five on the first measurement, which is how the guard got written. Roster 64 → **65**; read "1,085" until §36 named the pay type a MOVED shift keeps 2026-12-07 — `icsPlanFromExisting` re-applies `shiftType` verbatim when a feed moves a shift to another day, which is the right default and is wrong often enough to say out loud: a weekend shift traded onto a weekday stays priced at the weekend differential, and `fmtShiftUpdate` named date, hours and start only, so the one field the move does NOT touch was the one field the confirm card never mentioned. Twelve assertions, six measured breaks, **two of them CONTROLS** — a retimed-only plan and a no-update card must each carry NO such line, because the obvious implementation (print it whenever there are updates) is green on all ten of the others and would put the note on 125 of the 2026-10-08 sync's 128 updates, where the kept pay type is still the right one. Display only, and the split is deliberate: re-pricing a moved shift moves a displayed figure and is Invariant 3. The figure also read "1,074" for a night because #241 added eleven §65 rows without updating this line — regenerate it from a run, which is what the parenthesis at the end of this list says; read "1,065" until §32 made the 20+ hour card's "Not now" a dismissal of ENTRIES rather than of the card 2026-12-05 — `setShowLongReview(true)` has exactly one call site, so the flag it wrote was a permanent device-wide mute of the only route to the repair sheet, and `clearAll` never touched that key, so the recovery the persona report assumed did not exist; nine assertions, six measured breaks, and break 3 found a flash in the fix's own first draft. The new rows swallow their waits so a missing card is a FAIL and not a 30s timeout, which is §50 and §51's lesson adopted rather than re-learned; read "1,056" until §64 pinned the two plain-language glosses onboarding v2 deleted 2026-12-04 — on 2026-08-20 a persona pass shipped three glosses for a first-year nurse, and #167's funnel rewrite dropped the taxes screen and replaced the differentials screen, so two of the three left the app with the screens that carried them while `docs/onboarding-funnel-spec.md` recorded the cause without noticing it; measured, `grep -c "required, same for everyone"` and `grep -c "the word you'll see"` were both **0** while `FICA` was still printed to her in the Breakdown and in Settings. **Nothing here could have said so** — BACKLOG.md's 2026-09-12 entry recorded them as *already served* for 55 days, because copy not asserted off the rendered DOM is deleted by the next rewrite with nothing to notice; §26 pins NurseGrid's labels for exactly that reason and these had no equivalent pin. Nine assertions, five measured breaks, two of them CONTROLS (the gloss landed on FICA and **nowhere else**, so a future blanket note over every deduction row fails here; and the one surviving gloss still renders, which is what proves the shared-style tidy neutral). Break 3 is the one worth keeping: reverting screen 6's line leaves *"names the word"* **green** and turns only *"defines it"* **red**, because `EXTRA_LABEL`'s own *"Night & weekend differentials"* already holds the word — so a single row matching `/differential/i` would have been permanently green, §58's condition-guard lesson arriving in copy. Labels only: `calc.fica` is read, never computed, and the row's new third slot is a string the `.filter` and the bar scale cannot see, both reading index 1. §58's roster 62 → 63 (and 63 → 64 with §65 on 12-06, which this line also lagged); read "1,027" until §63 pinned the operating committee's caps 2026-12-03 — the caps' counting was two marker-family regexes, so a seat queue normalized from `1. ` to `- ` scored **zero** and a nine-item queue left the gate green, `## Needs Pat` renumbered the other way did the same, a fourth **real** thread parked outside `## Threads` was invisible to the cap while the SessionStart hook announced it as a 4th live thread, and the hook's own second copy of the thread pattern required an em-dash so one keystroke dropped `personas` out of every session's context with the cap still green; wrong in the other direction too — a `### How to read this` note turned the gate RED claiming `4 threads (cap 3)` about a file with three, and a fenced numbered list in a seat queue fired the cap. Sixteen breaks, ten GREENS, measured both ways: neuter the caps and all sixteen go red while all ten stay green; restore the regexes and the clean tree is **still green**, four breaks pass a deliberately broken tree and exactly two GREENS go red. §58's roster 61 → 62, which costs two lines — `SECTIONS` and the full-run floor; read "1,012" until §58 grew its CONDITION GUARD 2026-12-01 — `ok()` was `if (cond)`, so **any truthy value was a pass**, and in an async suite the realistic shape of that is one keyword wide: `ok('the sheet is open', page.locator(sel).isVisible())` hands it a Promise, every Promise is truthy, and the row prints PASS forever whatever the page does. Of 959 `ok()` call sites, 31 pass an `await` expression and **136 pass a bare call**. This is the hole the roll-call is blind to by construction: that clause asks whether a section RAN and whether it RECORDED anything, and a permanently-green assertion did both. `ok()` now records a **FAILURE** when the condition is not a boolean — a Promise or any thenable (caught by shape, not `instanceof`, and named as a missing `await`), a function referenced instead of called, `undefined` (the argument omitted — a harness fault, not a `false`), `null`, an object, an array, a string, a number. A number is rejected **on purpose**: `ok(…, arr.length)` reads as a test and is a coercion, and that is the one false-positive direction to expect — intended friction of the same kind the storage-key set takes. **No live defect, and it was measured rather than assumed**: a full instrumented run found **1,012 of 1,012 conditions already boolean**, and all 959 call sites parsed with **none statically suspect**, so nothing was refactored to adopt it. Two independent halves — twelve pure rows prove the classifier, and one **wiring** row proves `ok()` consults it by reading `condSeen` against the assertions recorded before §58's own rows add to either number, so a guard that is DEFINED and never called is caught by arithmetic. Measured: neuter the classifier → **ten pure rows red, wiring row green**; delete the call from `ok()`, or the counter → **wiring row red alone**. Five breaks, one GREEN; "1,002" until §62’s worker-bytes check 2026-11-17, "985" until §61’s sync-plan-size check 2026-11-16, "962" until §60’s SRI-hash-vs-bytes check 2026-11-15, "935" until §59's access-watch classifier 2026-11-13, "922" until §58's roll-call 2026-11-12 — **the suite's own roster**: 61 declared sections, and the run fails if one never ran, if one ran and asserted **nothing**, or if the roster and the file's `want(n)` guards disagree in either direction. It sits **outside `want()`** on purpose, because the run it most needs to speak up on is a narrowed one; adding a section costs one line in `SECTIONS`, which is the same friction `check_build.mjs`'s roster took and is the point — a roster derived from the file it checks cannot catch the file. "910" until §57's Babel-note filter 2026-11-03, "902" until §56's Clear-all-data feed delete 2026-11-02, "883" until §55's dated pay items landed with #191 2026-11-01, "869" until §54's feed-credential redaction 2026-10-28, "860" until §53's browser resolver 2026-10-25, "852" until §52's .ics round trip 2026-10-24, "850" until §30's webfont-guarded wordmark fit 2026-10-23, "832" until the stepper sync opt-out 2026-10-22, "817" until the banner sync opt-out 2026-10-21, "802" until effective-dated rates 2026-10-20, "791" until the empty-day save 2026-10-18, "786" until the paystub empty-parse counter 2026-10-17, "772" until the manual-sync switch 2026-10-16, "765" until the planner-delete uid memory 2026-10-15, "757" until the paystub photo refusal 2026-10-14, "751" until the paystub-reader failure 2026-10-13, "736" until the pay events 2026-10-11/12 merged, "725" until the anon-id freshness flag 2026-10-12, "694" until the FICA health-premium split 2026-10-11, "682" until the configurable work period 2026-10-10, "633" until onboarding v2 2026-10-10, "632" until the core-extraction probe 2026-10-10, "591" until the re-sync dismissal 2026-10-10, "571" until the import-update disclosure 2026-10-09, "555" until the exhausted-load banner 2026-10-07, "539" until the cloud-load retry 2026-10-06, "518" until the unload-save keepalive 2026-10-05, "496" until the time-off repair path 2026-10-04, "467" until the hero-stats change 2026-10-03, "456" until time-off entries got their own default 2026-10-03, "455" until the weekend-pickup card was hidden 2026-10-03, "450" before the second 2026-10-03 change, "437" before that — regenerate the figure from a run, don't trust the line). `buildScratch` emits a local copy of `ops.html` too, so the console's gate is drivable. **The browser is discovered, never pinned** (2026-10-25): `chromiumLaunch()` in `harness.mjs` is the one resolver all three Playwright entrypoints share — newest headless shell, then `/opt/pw-browsers/chromium`, then the newest full build, then **`null`** so playwright-core resolves its own on CI. A pinned path that has moved kills the suite with Playwright's "just installed or updated" banner, which is a **harness error, not a failed assertion** — the gate reads un-run rather than red. Pinned by `tests/smoke.mjs` §53, which runs *before* `chromium.launch` so that break prints a FAIL instead of only an exception |
| `scripts/ops_gate_probe.sql` | the adversarial probe set for the ops console's guard — non-admin, `anon`, revocation, and the positive control. Run it before trusting `/ops.html`; the SQL editor's default session is a superuser and both obvious probes lie |
| `scripts/silence_watch.mjs` + `scripts/test_silence_watch.mjs` | is the app silent because nobody came, or because telemetry is broken? Four verdicts (`FRESH` / `SILENT_BUT_HEALTHY` / `SILENT_AND_UNHEALTHY` / `UNKNOWN`), always saying which side it could establish. Reports rather than alarms — only a silence *with* a failed health check exits non-zero. Needs network + `SUPABASE_ACCESS_TOKEN`, so like `tests/equality.mjs` it is not in CI; its 39-assertion classifier suite is |
| `scripts/access_watch.mjs` | is production's ACCESS posture still what the invariants claim? Reads `pg_class`, `pg_policies` and `pg_proc` and grades **16 rules**: `ical_subscriptions` owner-only with **no `anon` grant** (Invariant 13's RLS clause, whose own `Verify` line said `rls_audit.js` is *not in git, so currently unreproducible* — this is that check, in git), `user_data` owner-gated (Invariant 4's table, where `anon` DOES hold grants so RLS is the only barrier), `events`/`feedback` with no SELECT for `anon` or `authenticated`, `ops_admins` still at **zero** policies, and the five `ops_*`/`is_ops_admin` functions not executable by `anon` and still SECURITY DEFINER. Four verdicts (`TIGHT` / `LOOSE` / `UNKNOWN` / `UNREACHABLE`); only `LOOSE` exits 1. Two asymmetries are the reason it is not a grep: a **null `relacl` is owner-only** (tight) while a **null `proacl` is `PUBLIC EXECUTE`** (loose — a new `ops_*` function is anon-callable the moment it exists unless something revokes it), and a grant to `PUBLIC` reaches `anon` without the word "anon" appearing. A missing subject is `UNKNOWN`, never a pass by omission. **It is not a probe** — it never connects as `anon`, so a policy owner-gated in shape and wrong in logic passes; `scripts/ops_gate_probe.sql` is still the thing that exercises the gate. Read it as "nothing has been loosened". Needs network + `SUPABASE_ACCESS_TOKEN`, so the live half is not in CI; its classifier is, as `tests/smoke.mjs` §59 (27 assertions, eight measured breaks) — deliberately inside the suite CI runs rather than a fourth orphan suite |
| `docs/onboarding-funnel-spec.md` + `scripts/onboarding_funnel.sql` | onboarding v2's spec (every screen, the field each answer sets, the event it fires) and its funnel query — devices per screen, answer mix, back-outs, completion, with the harness pair, `nostore-`, insiders and crawlers excluded |
| `scripts/dashboard_snapshot.sql` + `.mjs` + `scripts/test_dashboard_snapshot.mjs` | one query → one JSON blob for the ops dashboard; the `.mjs` folds in the event-name inventory read from `index.html`, which is the whole basis of `dead_events` — *which instrumented event has never fired*, i.e. which shipped feature nobody has touched. **An AST walk since 2026-11-09, never a grep.** It had been `/track\('([a-z_]+)'/`, so a name had to be a bare literal immediately after `track(`, and four shapes had grown past it: the ternary `track(verb==='removed' ? … : …)` the raise (#187) and dated pay items (#191) both use, `trackOb` (the onboarding whitelist wrapper), and `eventRow` (the keepalive beacon, which is the only route `session_end` takes). Eight names missing — `ob_view`/`ob_answer`/`ob_back`/`session_end` were firing from outside the list, and the four `rate_change_*`/`pay_item_*` names have **zero rows**, which is exactly what `dead_events` prints and could never contain. So the tool for "has anyone used this" was blind to the two newest money features; the 10-20 backlog claim that the raise shipped with *no* telemetry was false for six nights for the same reason. Four callees count, conditionals resolve per branch, relays are counted as forwarders rather than named, and **anything unresolvable throws** — there is deliberately no regex fallback, because a fallback that returns the old short list is the bug. 63 names, was 55. Its suite: 44 assertions, nine measured breaks, one of which runs the old regex and requires it to come back short — and since 2026-11-10 `check_build.mjs` holds the same guard, because that suite is not in CI |
| `scripts/deploy_watch.mjs` + `scripts/test_deploy_watch.mjs` | is what is MERGED actually LIVE? Hashes four of the publish set's five files against the deploy branch's git blobs — `deploy.yml` copies them verbatim, so a sha256 match is conclusive and needs no marker string. Five verdicts (`LIVE` / `BEHIND` / `NOT_THE_APP` / `UNKNOWN_BUILD` / `UNREACHABLE`); `BEHIND` names the commit actually being served and how many changes are unshipped. **It fetches the deploy ref before judging anything against it** (2026-10-19) — on 2026-10-11 it printed `LIVE` 24 seconds after a merge, naming the *pre-merge* commit, because the local clone was behind origin and `history[0]` was not the tip; a fetch it cannot complete now degrades `LIVE` to `UNKNOWN_BUILD` rather than printing a warning, because the verdict word is the part that gets read. **And it no longer names a commit a shallow clone cannot know** (2026-11-06) — containers here clone shallow (Invariant 10), a shallow boundary commit is parentless so `git log -- <path>` reports it as the commit that *added* every file in its tree, and for `privacy.html`/`ops.html` — unchanged since 2026-09-24, every real change below the boundary — the walk returned that one entry and the watch printed it as the commit being served. That figure drifted with the clone depth and eight consecutive grooms wrote a paragraph calling it an artefact. It is `history[0]`-is-not-the-tip through a door the fetch guard cannot cover: that guard proves the ref is *current*, not that the history behind it is *complete*. The **verdict is deliberately unchanged** — the newest commit the walk can see carries the tip's blob either way, so `behind: 0` still proves the bytes are current, and downgrading two files nightly in a clone shape that is normal here would be crying wolf; the attribution was what was false, so the attribution is what changed. **And since 2026-11-18 it reads `pdf.worker.min.js` too, which is the live half of Invariant 2's newest clause.** It had been excluded for being "a megabyte that has never changed" — the same sentence as "nothing in this repo has ever read a byte of the copy real users execute". `tests/smoke.mjs` §62 (2026-11-17) proved the *committed* worker is byte-identical to `pdfjs-dist@3.11.174`'s `build/` file and said in as many words that it never fetches badgebudget.com; the live half was **one hand-run curl on one night**, which that band filed as "the natural home is `deploy_watch.mjs`". The two join through the property this whole file rests on: `deploy.yml` copies the publish set verbatim. Graded like `privacy.html`/`ops.html` — 200, not empty, then the hash, which is where all the work is — and in this container its walk hits the shallow boundary, so it prints the truncation sentence and reads LIVE. **It can also fail the run**, which is the point: a pin bumped in `index.html` with the file left behind kills the paystub reader outright (pdf.js compares the two versions itself and throws), and that is now a `BEHIND` instead of a silence. **Every file is hashed from BYTES now, not from `res.text()`** — the comparison was never of the served bytes, it was of a re-encoding of a decode of them, which is lossy for anything not valid UTF-8; measured 2026-11-18 the live worker is 1,087,212 bytes against 1,087,181 characters and index.html 579,910 against 578,622, so the two reads were never the same question even where they agreed. Stated in the direction it actually runs: a re-encode can only ever **miss** a blob it should have matched, so what this removes is a permanent false `UNKNOWN_BUILD`, never a false `LIVE`. The decoded string still feeds the shape guards, because a character floor and an SRI count are questions about text. Needs network, so like `silence_watch.mjs`'s live probes it is not in CI; its 121-assertion classifier suite is (98 until the worker clause 2026-11-18, 84 until the truncation clause 2026-11-06) |
| `docs/reddit-persona-pipeline.md`, `reddit_seed.json`, `reddit_personas.json`, `reddit_intake_prompt.md` | Reddit insights → backlog candidates → persona testers |
| `docs/personas/` (`asks.json`, `canaries.json`) | the jobs each persona needs done, with pass/fail acceptance; what the nightly's blind eval grades against. Pat's to edit, never the loop's (2026-12-22) |
| `docs/ops-console-scope.md` | the ops console design record — why an artifact can never be live, the three read-path shapes and why security-definer functions won, the wedge that shipped, phases 2–4, and the written-down line on what the console may never show |
| `docs/swap-board.md` | swap-board design, anonymity model, audit history, verification standard |
| `docs/data-deletion-spec.md` | the account-and-data deletion design record (2026-11-08, spec only, nothing built) — the twelve tables that hold a signed-in user's data and which six have no client DELETE policy, the two security-definer functions, the eight-probe gate, and the **finding that `privacy.html`'s emailed account-deletion promise is unkeepable today**: `events.user_id` and `feedback.user_id` are `ON DELETE NO ACTION` FKs to `auth.users`, so deleting any of the 4 accounts raises 23503 by every route |
| `docs/domains.md` | registrar, DNS, renewals, OAuth consent-screen limitation |
| `docs/council.md` | the council charter — the 13×10 lens/slice matrix, the ≥8/10 standard, adversarial verification, and what a run deliberately does not do. Runnable form: `.claude/workflows/council.mjs` |
| `docs/history.md` | dated log of decisions, incidents and resolved work (council runs, the sync P0, NurseGrid research) |
| `docs/state-brief-2026-09-02.md` | adversarially-verified repo survey + a 23-item prioritized cleanup list |
| `docs/agent-gateway-scope.md` | the "one domain, two surfaces" (UI + MCP) design: core extraction, versioned ops, an MCP Edge Function on Supabase OAuth, an ops manifest. Design only — nothing implemented |
| `docs/scaling-and-burn.md` | capacity + cost ladder to 100k users, the pre-scoped infra levers with trigger thresholds, the density/retention metric definitions (runnable SQL), and the transferability checklist. Strategy only |
| `docs/pay-rule-patterns.md` | 30 public contracts (21 police, 4 nurse, 5 other hourly): the pay-rule patterns, the pay model broken into primitives, probes of phantom overtime by schedule, 12 missing primitives ranked, and why no records request is needed. Research only. Its Upper Darby predecessor: `docs/police-pay-rules-draft.md` |
| `docs/session-2026-10-10-pay-patterns-and-onboarding.md` | decision record for the multi-persona onboarding plan: personas as presets, PRN/part-time, first-party funnel tracking, and the six-session build order |
| `docs/session-2026-10-10-onboarding-v2-and-work-period.md` | handoff for the session that shipped sessions 1–2 (#167, #168) and the field evidence (#169): decisions, findings, and the order from here (FICA health-premium fix next) |
| `docs/pay-events-spec.md` + `docs/session-2026-10-11-pay-events.md` | session 3's wage-core spec (per-shift overtime multiplier, court/call-back/report minimums, the 29 CFR 778.221 threshold ruling) and its session log, which ends with the ready-to-paste kickoff prompt for session 4 (dated pay items) |
| `design-system/` | 12 static HTML spec pages + `cards.json` from the 2026-07-29 Liquid Glass pass. Reference only: not deployed, not loaded by the app, may lag `index.html` |
| `.mcp.json`, `.agents/skills/`, `skills-lock.json` | Supabase MCP server config + vendored Supabase skills (symlinked, hash-pinned) |
| `.claude/skills/{ship,wage-core,harness}/` | the project's own skills — the deploy ritual, the Invariant 3 protocol, and the test rig. See Skills |

## Invariants — never weaken, never rename

`scripts/check_build.mjs` gates **1, 2, 4, 5, 6, 8 and 9** on every PR. **7, 10, 11 and 12 are
human-held** — no machine sees them. **3 and 13 are PARTLY gated and the gate says which part:** 3's
persona rule only (2026-10-10), and 13's three mechanical clauses — the feed field staying out
of `serializeState` and `ical-proxy` logging nothing (2026-10-26), and the .ics parser keeping no
titles (2026-10-29). Everything else in 3 and 13 is
human-held, and the gate's roll-call keeps naming it: "13 is checked" would be a worse claim than
"13 is not".

Each one carries a `↳` trailer in a fixed shape: **Detect** (what would tell you it is *already*
broken in production), **Blast** (what breaks, and how widely, when it is) and **Verify** (the
command that proves it holds right now). The prose is for a reader; the trailer is a fixed shape so
it can be parsed later instead of re-excavated from the history — it is the remediation graph in
denormalized form, so don't strip it as decoration. `Detect: none` is not a hole in the notes, it
is the finding: **exactly one invariant (4) has a live production signal**, and it was added *after*
the 47-day outage it exists to catch.

1. **Boot hardening** in the plain-JS boot script: 8s watchdog error screen; Supabase client creation
   null-guarded (app degrades to localStorage-only if the CDN script fails); `getSession()` raced
   against a 4s timeout (WebKit deadlock — iPhone Chrome is WebKit too). These fixed a long-standing
   iPhone infinite spinner.
   **The gate READS these three mechanisms since 2026-11-25; before that it grepped for them, and
   the clause was wrong in BOTH directions.** The check was five substring/regex tests over the
   whole 580KB file and its label printed four property-words — `watchdog + null-guard + 4s
   getSession race + error buffer`. Measured against it before anything was written, **seven
   realistic edits left the gate printing `All 21 mechanical checks passed`** and **three
   behaviour-neutral edits turned it RED**: green on every edit that breaks the app, red on every
   edit that does not, which is the worst available shape because the red half is what gets a
   check weakened by whoever meets it. The seven: **`withTimeout` neutered to `(p, ms) => p`**
   (one line, the shape anyone reaches for while debugging, and it removes the race from
   getSession *and* all thirty-odd other call sites at once — the old regex matched the call, so
   it still matched); **`return;` at the top of the watchdog callback** (the 8s timer still fires,
   `}, 8000);` still matches, the splash is never replaced — the infinite iPhone spinner this
   invariant was created to fix, restored verbatim); **`createClient` called unguarded with the
   old guard left behind as a comment** (three of the five clauses were `includes()` over the
   whole file, so a *comment* satisfied them); **`window.__logClientError` no-opped with a leading
   `return`** — the edit CLAUDE.md elsewhere names as the dangerous direction for this very
   mirror; **`window.__bootError`'s assignments removed with the name surviving in a comment**;
   **the watchdog bumped to 30s with an unrelated 8-second timer added elsewhere** (the regex was
   unanchored over the whole document, so it never cared *which* timer carried 8000 — any future
   8s toast re-arms it permanently); and **the getSession race dropped at the call site**, its
   shape surviving in a comment. The three false positives were hoisting the watchdog delay to a
   named constant, writing the guard as `window.supabase?.createClient`, and hoisting the 4s
   timeout to a constant — a linter suggests all three.
   The four properties are read from the two inline scripts' ASTs now. A comment cannot satisfy
   an AST walk, which is most of the fix; the rest is that each property is asserted where it
   lives. **`withTimeout` must BE a race** (a `Promise.race` inside its own declaration), not
   merely be called. The watchdog is identified by **the error screen it writes** rather than by
   its delay, so the delay is then resolved through a constant binding and compared — which is
   what makes the hoisting edits green and the 30s edit red. Every `createClient` call must sit
   inside the guarded conditional and every `getSession()` call inside a 4s `withTimeout`, so a
   *second* unguarded call added later fails too. Anything unresolvable **throws**: no substring
   fallback, because a check that shrugs at a boot script it cannot read is the hole being
   replaced. The two cheap presence tests are kept ahead of the walks on purpose — they fire even
   if the derivation is defeated by a shape it cannot read — but they are no longer what holds
   the invariant, and the label no longer implies they are. **No live defect was found**: all
   three mechanisms are intact today, so this is a regression guard like §54 and §62, not a fix.
   **Twenty-two deliberate breaks** in `scripts/test_check_build.mjs`, one per `must()`, plus
   **three GREENS**, falsifiable in both directions and both measured 2026-11-25: neuter the
   check and **all twenty-two breaks stop failing while all twenty-one GREENS stay green** (0
   still red, 21/21 green). One of those rows caught a bad assertion of its own before it
   shipped: the first draft asserted `bootErrReads >= 1` over the whole boot script, which is
   vacuous in the direction that matters — two of the three reads are the
   `if(!window.__bootError)` guards in the listeners, so deleting **the error screen's own read**
   left the count at 2 and the break passed a deliberately broken tree. It is scoped to the
   watchdog callback now. Gate still 21 checks.
   ↳ **Detect** none — a device that never boots never fires `app_open` and never flushes the error
   buffer, so the spinner was invisible in analytics for its entire life. **Blast** every WebKit
   device including iPhone Chrome; app unusable, silently. **Verify** `check_build.mjs`'s `[1]`
   check, which since 2026-11-25 parses both inline scripts and prints what it read
   (`watchdog 8000ms writes the screen, 1 createClient guarded, 1 getSession raced via
   Promise.race, …`) instead of four property-words; plus `tests/smoke.mjs` §1 (boots), §5
   (`getSession` hangs), §6 (Babel blocked).
2. **SRI on all 5 CDN scripts** (`grep -c 'integrity="sha384-' index.html` → 5), exact pinned versions.
   ↳ **Detect** none — SRI *working* is a blocked script, which surfaces as the watchdog screen,
   indistinguishable from a CDN outage. **Blast** without it a CDN compromise runs arbitrary JS with
   the whole `user_data` blob in reach. **Verify** the grep above; gated by `check_build.mjs`.
   **The grep above is `index.html`, and the publish set ships a SIXTH pinned script — gated
   since 2026-11-20.** `ops.html` loads supabase-js from jsDelivr with its own `integrity`
   attribute: a second copy of the app's pin, in a different file, on the same origin, and the
   gate's `[2]` check counted five attributes in one of the two files. Measured against that
   clause before anything was written, **three** edits to `ops.html` left the gate printing
   `All 21 mechanical checks passed` — corrupting its hash, pasting React's hash into its row,
   and **deleting its `integrity` attribute outright**. A fourth, bumping the version in its url,
   did fail, but incidentally: the harness-pin check reads that url only because
   `buildOpsScratch` finds the row by substring, so the url was held by a check that does not
   care about it and the hash was held by nobody. The missing-attribute case is the one that
   matters, because it is the only one that fails **open** — a wrong hash blocks the script and
   kills the console for its two admins, while a missing one loads a third party's JavaScript
   unverified into the origin that holds `user_data` and the auth session, which is this
   invariant's own stated blast radius arriving on the one page in the publish set the count
   never covered (`ops.html` borrows the app's session precisely because it is same-origin). The
   rule gated is **identity, not a second byte check**: every remote `<script>` in `ops.html`
   must carry a sha384 pin and must be a row `index.html` also ships, same url and same hash.
   That closes the chain without duplicating work — `tests/smoke.mjs` §60 proves index.html's
   five hashes match the bytes, and the gate proves the console carries one of those five
   verbatim — and it is deliberately strict: a library only the console needs has to be pinned
   there on purpose, the same intended friction the publish set and the storage-key set take.
   The check's label was `SRI on all 5 CDN scripts` and is now **`SRI on every CDN script the
   publish set loads`**, because leaving a number in it that counts the wrong set is the defect
   being fixed. No bad hash was found; both copies agree today. Five deliberate breaks in
   `scripts/test_check_build.mjs`, one per clause including the anti-vacuity floor, and a
   **third GREEN** — `ops.html` writing its attributes in a different order must leave the gate
   green, because the obvious implementation is a whole-tag string match that is green today
   only because both files happen to use the same attribute order.
   **Two sibling controls now sit in the same `[2]` check band.** The first is the `<meta>` CSP,
   gated since 2026-10-30: SRI pins *which file*, the CSP permits *which host*, and the CSP is the
   one that fires first — a host it does not list means the script is never fetched, so its hash is
   never compared and the count still reads 5. The second, since 2026-10-31, is the **same-origin**
   `pdf.worker.min.js`: the sixth script this app loads, which SRI cannot cover (a worker takes no
   `integrity` attribute) and the CSP check cannot see (it walks tags; this one is a URL in
   JavaScript). See Architecture for what each of the three does and does not check.
   **Its BYTES are compared too, since 2026-11-17, by `tests/smoke.mjs` §62 — and that closed the
   last script in this app that ran with no integrity check of any kind.** The same overstatement
   §60 found in the SRI row was sitting one file over: the `[2]` worker check reads **two
   substrings** out of 1,087,212 bytes — pdf.js's own `does not match the Worker version` guard
   and the literal `"3.11.174"` — and printed `worker agrees`. Both are satisfied by two short
   strings anywhere inside a megabyte of otherwise arbitrary code, and **nothing in this repo had
   compared the shipped worker to the build its pin names**. The demonstration is mundane and it
   is re-run on every CI pass: `pdfjs-dist` ships **two** worker builds at every version, `build/`
   and the ES5-transpiled `legacy/build/`, and at 3.11.174 they differ by **46,448 bytes** while
   the legacy file carries *both* strings. Measured 2026-11-17: swap it in and the gate prints
   **All 21 mechanical checks passed**. It also passes §10, which drives a real PDF end to end,
   because the legacy worker *works* — so the two mechanisms that touched this file caught a
   worker that was broken or a version behind, and neither could tell one 3.11.174 build from
   another. No bad byte was found; the shipped worker is byte-identical to npm's today, so this is
   a regression guard like §54, not a fix. Why it matters more than its size suggests: the worker
   is **65% of the executable weight this site serves** (1,087,212 against index.html's 579,910),
   SRI structurally cannot cover it, the CSP declares no `worker-src` so `default-src 'self'` is
   an *origin* check rather than a content one, and it is the code that actually parses the one
   input this app takes from outside itself — a paystub PDF she picks, which is the very threat
   model `isEvalSupported:false` is gated for. Ten assertions, **six measured breaks**; the two
   anti-vacuity rows are labelled CONTROLS and the comment states what they cannot do (neither
   catches a miswiring that hashes one file twice — the breaks cover that), while break 6 confirms
   what they can: a `sha256` neutered to a constant fails **both**. The gate now prints which of
   the two questions it is answering.
   **§62 reads the REPO's copy; `deploy_watch.mjs` reads production's, nightly, since
   2026-11-18.** §62 hashes the working tree against `node_modules` and never fetches
   badgebudget.com, so on its own it establishes that the *committed* worker is the pinned build
   and not that the bytes real users execute are. Those are different claims and the deploy path
   is what joins them. For one night the live half was a hand-run `curl` — one fetch, one
   agent's eyes, nothing re-checking it — which is now `pdf.worker.min.js` being the fourth file
   in the publish set that `deploy_watch` hashes against its git blob. So the chain is closed at
   both ends on every nightly: npm's pinned build = the committed file (§62, in CI) = the bytes
   badgebudget.com serves (the watch). The watch is **not** in CI, because it needs network; see
   its row in *Where things are*.
   **And since 2026-11-15 the hash itself is compared to the BYTES, by `tests/smoke.mjs` §60 —
   not by the gate, and the reason is worth keeping.** The grep above counts *attributes*; the
   `[2]` check counted five of them and printed `5/5 pinned + hashed`, and the second word was
   false — nothing in this repo had ever read a byte of those five files. Copy a hash from the
   wrong row, or bump a pin and leave the hash, and the browser fetches the file, the digest
   disagrees, the script **never runs**, and Invariant 1's watchdog shows the boot error screen to
   every visitor with `Detect: none`. The suite that boots the app was blind to it **by
   construction**: `buildScratch` strips every `integrity` attribute (`harness.mjs`:95) and
   rewrites the five CDN urls to `node_modules`, so the one place the app actually runs is the one
   place SRI is guaranteed not to be enforced. §60 lives in the smoke suite rather than
   `check_build.mjs` for a practical reason too: CI's `gate` job installs `@babel/standalone`
   alone, while the `smoke` job vendors all five pins, so it is the only required check that *has*
   the bytes. **Four of the five verify exactly** — unpkg and cdnjs serve the npm tarball file
   unchanged. The fifth cannot and the exemption is **asserted, not assumed**: jsDelivr
   *generates* `supabase.min.js`, which `@supabase/supabase-js` does not ship (`dist/umd/` holds
   only `supabase.js`), so the rule is that exactly one row may be exempt, it must be a jsDelivr
   url whose basename is the `.min.js` of its local counterpart, and **npm must still not ship
   that file** — if it ever starts, §60 fails and the exemption gets re-read instead of outliving
   its reason. 23 assertions, twelve measured breaks, every row covered by at least one. The gate
   now prints what it actually checks.
3. **Wage-core** (`shiftGross`, `hourlyRate`, `computeNet` — the per-paycheck tax model shared by the
   hero and the pattern lab since #65, with two pre-tax buckets since 2026-10-11: retirement is FICA
   wages, Section 125 health premiums are not — `calc` and the **`periodPaycheck`** it calls, **`keepRatioOf`**
   (both hoisted out of `App` 2026-10-07 so the gateway prices with the same function), `statOf`/`ptoStatOf`, `patternMetrics`,
   `patternCellToShift`, **`sampleNet`**, **`keepRatio`**, `firstActiveShiftType`,
   **`workPeriodRule`** / `workPeriodChunks` (which hours count toward overtime, and in which
   paycheck — since 2026-10-10), **`otMultOf`** / **`minHoursOf`** / **`minimumTopUpCents`** (the
   per-shift multiplier and the court/call-back minimum — since 2026-10-11), **`rateOn`** /
   `rateEntryOn` / `sanitizeRateChanges` (which rate a date is priced at — a raise takes effect on a
   date, and **a shift carries no rate**; since 2026-10-17), the
   rate/differential coercions in `sanitizeData`, the `BONUS`/`BONUS_LABEL` tables, and the helpers
   the public names wrap — `shiftGrossCents`, `hourlyRateCents`, `paidHoursOf`,
   `overtimePremiumCents`, `toCents`/`fromCents`/`roundCents`. The list is examples; the test is
   whether a change can move a displayed dollar figure, including arithmetic in a UI component
   that prints one): touch only in a dedicated session, with the
   wage-math probes **and the hero/breakdown equality assertion against the deployed build**, never in
   a nightly build. Adding a sanitizer branch for a *new* data shape (as #62 did for `goals`) is fine
   in a nightly if it comes with a unit test and the existing probes stay green.
   ↳ **Detect** none automated — a wrong take-home figure throws no error, so the *A number looks
   wrong* feedback tile (2026-09-13) is the only channel, and it is opt-in and human. **Blast** every
   displayed dollar figure, i.e. the one thing the app is for. **Verify** the `wage-core` skill:
   baseline probes, a new assertion for the changed behaviour, then the equality check against the
   **deployed** build. Probes live in `tests/smoke.mjs` §1; `check_build.mjs` reports this UNCHECKED
   on purpose — except one rule inside it, gated since 2026-10-10: no wage-core definition may name
   a persona, work status, union answer or the preset table (a persona sets starting values only),
   and since 2026-10-11 nor the `payEvent` label (court / call-back / report — the hours are the pay).
4. **Every write to `user_data` carries a conflict target.** `saveToSupabase` upserts with
   `{onConflict:'user_id'}`: the table's PK is a generated `id` and
   `user_id` carries a separate unique constraint; without the option every save after the first fails
   with 23505. That silently broke cloud sync for every signed-in user from 2026-07-07 to 2026-08-23.
   Companion rules from the fix: the per-user failed-save backup carries `savedAt` and wins when newer
   than the cloud row; `console.error` is mirrored into the error ring buffer.
   **The rule is about the TABLE, not about that one function, and the gate said otherwise until
   2026-11-22.** This entry used to be titled `saveToSupabase upserts with {onConflict:'user_id'}`
   and its check was a single regex over the whole file that printed the word `present`. There are
   **two** write paths: the supabase-js upsert above, and the keepalive unload flush
   (`beaconSaveUserData`, 2026-10-05), where the same rule is spelled `?on_conflict=user_id` +
   `Prefer: resolution=merge-duplicates` — stated three lines further down this file as *"or it is
   a plain INSERT and 23505s forever"* and held by nothing in the gate. Measured against the old
   clause before the rewrite, **six realistic edits left it printing `All 21 mechanical checks
   passed`**: the raw url losing its query param; its `Prefer` header losing
   `resolution=merge-duplicates`; a second supabase-js `.upsert()` with no options argument; a
   second path using `.insert()`, which takes no conflict target at all; a second raw POST
   carrying neither guard; and **`saveToSupabase` renamed**, where the regex matched the moved
   line and the check kept passing while the function its own label named no longer existed.
   `tests/smoke.mjs` §33 catches the first two at runtime off the intercepted request, so
   production was never exposed on those; the other four were caught by **nothing**, because §33
   asserts the one request it drives and a write path it does not drive is unseen.
   **It was also wrong in the other direction, which is the half that gets a check weakened.** The
   regex pinned the upsert payload's property *order* and the options object's exact spacing, so
   two edits that change no behaviour — reordering the payload's keys, writing
   `{ onConflict: 'user_id' }` with ordinary spaces — turned the gate **red** with the message
   *"the user_data upsert lost {onConflict:'user_id'}"*. Anyone who formats this file met a false
   accusation about the one invariant with a live production signal, and the obvious repair is to
   loosen the pattern. Both are GREENS in `scripts/test_check_build.mjs` now.
   The set is **derived** since 2026-11-22, the shape Invariant 5's check took on 2026-11-14 and
   for the same reason: a hardcoded pattern answers *"is this one still here?"* and can never
   answer *"are these all of them?"*. The walk resolves the supabase-js client from
   `createClient()` rather than assuming the name `supabase` (without that, `Array.from({length:n})`
   reads as a table this check cannot resolve), then requires every `.from('user_data')` write to
   be an `upsert` carrying `onConflict:'user_id'` — `.insert()`/`.update()` are rejected on
   purpose — and every raw POST to `/rest/v1/user_data` to carry both guards. A method other than
   POST is a read or a targeted write and needs neither; a conflict target is a property of a
   write. Three anti-vacuity floors (one per path, one for the client binding), and anything
   unresolvable **throws** — no regex fallback, because a check that shrugs at what it cannot read
   is the hole. Scope is `user_data` alone: `ical_subscriptions` and `swap_profiles` are both
   upserted in this file and neither is this invariant's table, because both have `user_id` as
   their PRIMARY KEY, so PostgREST infers the target and a bare upsert is correct (read off the
   live catalog 2026-11-22). No live defect was found — both paths are correct today — so this is
   a regression guard like §54 and §62, not a fix. **Twelve deliberate breaks** in
   `scripts/test_check_build.mjs`, one per `must()` and one per detector feeding the shared one,
   plus **three GREENS**, falsifiable in both directions and both measured 2026-11-22: neuter the
   check and all twelve breaks stop failing while the three GREENS stay green (88 passed / 12
   failed), and restore the old regex and **exactly** the two formatting GREENS go red while nine
   of the twelve breaks go green (89 / 11). That second run is the argument for the GREENS: the
   old clause is green on today's clean page, so nothing but those two rows can see it come back.
   ↳ **Detect** 23505 → error ring buffer → `client_error`, live since 2026-09-07 — *that channel did
   not exist during the outage, which is why it ran 47 days.* **Blast** every signed-in user, silent;
   cloud sync dead, data surviving only in the per-user localStorage backup. **Verify**
   `check_build.mjs`'s `[4]` check, which since 2026-11-22 derives every `user_data` write site
   from the file rather than grepping for one known line; `tests/smoke.mjs` §33 for the raw
   keepalive body at runtime; end-to-end, save twice and reload on a second device.
5. **Storage keys are data, not branding.** Renaming any of them orphans user data or severs analytics
   joins: `nursingWagePlannerData` (anonymous users' data — contains no brand string, so a
   ScrubPay→BadgeBudget find/replace misses it) and `nursingWagePlannerData::<uid>` (per-user
   failed-save backup); `scrubpay_anon_id`; `scrubpay_feedback_pending`; `scrubpay_pending_invite`;
   `scrubpayErrors` (`ERR_KEY` in the boot script; every read goes through it since #64);
   `scrubpay_events_pending` (deferred analytics events awaiting the next load).
   **Two more keys exist and are deliberately a SEPARATE tier** (named here since 2026-11-14,
   because the gate now derives the set and a key it cannot classify fails it):
   `scrubpay_ical_cta_dismissed` and `scrubpay_ics_longreview_dismissed`, the "Not now" on the
   NurseGrid connect card and on the long-shift repair card. Renaming one **re-shows a card she
   dismissed** — real, but not this invariant's blast radius, so do not read them as load-bearing.
   **That reading was only HALF right until 2026-12-05, and the second key is the half it got
   wrong.** It is true of the connect card, which CLAUDE.md says Settings keeps reachable. It was
   false of the repair card: `setShowLongReview(true)` has **exactly one call site** — the card
   itself — so while this key held the single flag `'1'` it was a permanent, device-wide mute of
   the only door to the repair sheet, and nothing in the app reopened it (`clearAll` removes
   `STORE_KEY` and the per-user backup and never touches this one, so even *Clear all data* was
   not a recovery — the persona report that found this assumed it was). A later sync importing
   fresh 24-hour time-off entries could then never surface them: the 312-phantom-hour case the
   card exists for, silently unreachable. It holds **the uids she waved off** since then, so a new
   suspect raises the card again while the entries she means to keep stay quiet — the rule
   `icsResyncDismissed` already applies to the re-sync banner (*"not this"*, never *"stop
   asking"*). Same key name on purpose: a rename orphans nothing here, and a **new** key is the
   one thing the derived set above charges for. Nine assertions in `tests/smoke.mjs` §32, six
   measured breaks. The tier classification stands now that the card has a way back; losing the
   key still only re-offers the review, which is the harmless direction.
   ↳ **Detect** none — a rename orphans data silently; the symptom is a returning user seeing an empty
   app and not saying so. **Blast** anonymous users lose everything (localStorage is the only copy);
   signed-in users lose the failed-save backup; `anon_id` joins break historically. **Verify**
   `check_build.mjs` asserts each key literal **and, since 2026-11-14, derives the set from the
   file** — it AST-walks both inline scripts for every `localStorage`/`sessionStorage`
   get/set/remove, resolves each key argument, and fails on one the lists above do not name. That
   second half is why this entry grew: the check printed `6/6 intact` for nine weeks while the
   app used **eight** keys. The two above shipped with features on 2026-10-01 and 2026-10-04,
   neither reached the list, and **nothing in this repo could have said so** — a hardcoded
   allowlist answers "are these still here?" and can never answer "are these all of them?". The
   keys it found are cosmetic; the defect was that the figure read like completeness. Same shape
   as Invariant 13's five-field parser whitelist and Invariant 8's exact publish set: a new key is
   intended friction, and it is classified in the same commit that adds it.
   Three further clauses the derivation carries, each with its own measured break: a key built
   from an unresolvable expression **throws** (no regex fallback — a check that shrugs at what it
   cannot read is the hole); the per-user backup builder must still be
   `STORE_KEY + '::' + uid`, because this invariant names `nursingWagePlannerData::<uid>` and
   **nothing had ever checked the `::`** — change the separator and every signed-in user's
   failed-save backup orphans, which is the copy that held their data through Invariant 4's
   47-day outage; and a walk that resolves **nothing** fails rather than reporting a clean sweep.
   supabase-js's own `sb-…auth-token` keys are recognised by shape and are not ours to name.
   Eight deliberate breaks in `scripts/test_check_build.mjs`, falsifiable in both directions:
   neutering the derivation turns the seven new ones red and leaves the presence break green
   (measured 2026-11-14, 55 passed / 7 failed). Folded into the existing check rather than split
   into a twenty-second, because it is one question asked from both ends and the misleading figure
   was that check's own output — so `[5]` stays a tag held by one check and its breaks need no
   label pin.
   **That figure was wrong for its first eight nights, and the derivation was not what was wrong**
   (found and fixed 2026-11-23). It printed **`45 sites`** while `index.html` holds exactly **35**
   (`grep -cE '(localStorage|sessionStorage)\.(getItem|setItem|removeItem)\(' index.html` → 35).
   The *keys* were always right — they go into a Set, which dedupes — but `sites` was a tally of
   **visitor invocations**, and every walk in the gate used to get its tree from
   `Babel.transform(…, presets:['react'])` with the visitor registered as a plugin. Under that
   preset a call inside a JSX attribute is visited **twice**: once in the JSX tree, and again
   after the transform re-inserts the same expression as an argument to `React.createElement`.
   Ten of this app's storage calls live in JSX attributes, which is the whole of the 45 − 35.
   Sites are keyed on the node's own offset now, so the figure is right **however many passes any
   future walk makes** — the fix is deliberately the dedupe and not "parse without the preset",
   which would be correct today and one preset away from wrong again. Nothing could have caught
   it: a figure is not a verdict, the gate passed either way, and no row in the meta-test read it
   until the ninth GREEN, which puts the old transform back and requires the number to stay 35.
   The anti-vacuity floor (`>= 25`) was met by either number, so it was never load-bearing here.
6. **`@scrubpay` is the .ics self-recognition sentinel**: export stamps UIDs as
   `scrubpay-<date>-<id>@scrubpay`, import drops any UID containing `@scrubpay`. Change either half and
   every previously exported event re-imports as a duplicate.
   **The gate READS both halves since 2026-11-30; before that it grepped for one spelling of
   each, and the clause was wrong in BOTH directions.** The check was a count of
   `/'UID:scrubpay-'\s*\+/g` and `html.includes("indexOf('@scrubpay')")`, and its summary printed
   `2 export stamps + import drops`. Measured against it before anything was written, **three
   realistic edits left the gate printing `All 21 mechanical checks passed`**: (a) the export's
   **`@scrubpay` suffix** changed to `@badgebudget` on both sites — the prefix the regex counted
   is untouched, while the import matches on the *suffix*, so every event this app has ever
   exported re-imports as a duplicate; it is the likeliest of the three, because the 2026-09-04
   ScrubPay→BadgeBudget rename kept these strings on purpose and a brand find/replace is exactly
   what it was keeping them from; (b) the drop condition **inverted**, `>=0` → `<0`, one
   character with the grepped substring surviving verbatim — the app then drops every *foreign*
   event and imports its own, which is worse than having no sentinel; (c) the drop **loses its
   `return`**, so the event is counted as dropped and parsed anyway. And **three
   behaviour-identical edits turned it RED**, which is the half that gets a check weakened by
   whoever meets it: `indexOf(…)>=0` written as `.includes(…)`, the sentinel hoisted to a
   constant (the natural tidy in a file that already has `ICS_OFF_TITLE_RE`), and the two export
   stamps written as template literals — the last two failing with the message *"import no longer
   drops its own UIDs"* and *"found 0"* about a file that does both correctly.
   Both halves are derived now. The export half is read as a **pairing**: every `BEGIN:VEVENT`
   the exporter writes must carry a UID whose resolved shape starts with `UID:scrubpay-` and ends
   with `@scrubpay`, so a third export site is covered the day it lands and an unstamped one
   fails whatever spelling it uses. UID expressions resolve through concatenation, template
   literals, constant bindings and a single-return helper — the last because consolidating the
   two near-identical stamps into one `icsUid()` is the most obvious tidy in that function, and
   the **first draft of this check went red on it** (caught by its own GREEN row before it
   shipped). The import half is read as **semantics**: the sentinel must resolve to the same
   spelled-once literal, the test's subject must trace through its binding to a VEVENT's `UID`,
   the comparison must mean *contains* (`>= 0`, `> -1`, `!== -1`; `> 0` is **rejected as
   unclassifiable** rather than guessed at), and the branch that fires must actually return.
   Anything unresolvable **throws**. The date is now asserted too, but only as structure — two
   dynamic segments, which `<date>-<id>` is and `<id>` alone is not — which closes the hole this
   entry used to name as left open. **No live defect**: both halves are correct today, so this is
   a regression guard like §54 and §62, not a fix. **Fifteen deliberate breaks** in
   `scripts/test_check_build.mjs` (the three that existed plus twelve) and **seven GREENS**,
   falsifiable in both directions and both measured 2026-11-30: neuter the check and **all fifteen
   breaks stop failing while all seven GREENS stay green** (0 still red, 7/7) — and that run is
   the **fifth** time the 11-23 parse-count row has caught something no break and no GREEN would
   notice, printing `4 AST parse(s) shared by 27 walk(s)` because the neutered check takes its
   three walks with it. The other direction is what earns the GREENS: restore the two regexes and
   the clean page is **still green**, **ten of the fifteen** breaks pass a deliberately broken
   tree, and **five of the seven** GREENS go red (5 still red, 2/7 green) — the three measured
   false positives plus the helper consolidation and the renamed-local one, each naming the old
   clause's own false accusation. Walks 27 → **30**, parses unchanged at 4.
   ↳ **Detect** none — the symptom is duplicate shifts after a re-import, visible to the nurse and
   reported nowhere. **Blast** every previously exported shift duplicates, inflating hours and every
   wage figure downstream of them. **Verify** `check_build.mjs`'s `[6]` check, which since
   2026-11-30 parses the exporter and the parser and prints what it read
   (`2 exported VEVENTs, each stamped UID:scrubpay-…@scrubpay; import drops on
   indexOf("@scrubpay") and returns`) rather than a count of one literal. Its predecessor is why
   the label says "both halves": measured 2026-10-24 that check guarded **one** half, all 14
   checks passing on a build whose export stamped `@badgebudget`, and the 2026-10-26 groom found
   a **third** hole of the same kind — one match required where the file has two stamp sites, so
   the time-off export could stop being self-recognised with the gate still green.
   **The gate is defence in depth here, not the only layer**: `tests/smoke.mjs` §52 runs in CI,
   reads the bytes of a real export and would have caught measured edits (a) and (b) before
   tonight. What the gate adds is a 3-second parse that names which half broke, and coverage of
   an export site §52 does not exercise. The
   round trip itself is pinned since 2026-10-24 by `tests/smoke.mjs` §52: it exports a real file
   from a seeded blob, asserts every UID off those bytes, feeds the file back through the picker,
   and confirms the import offers nothing and writes nothing. The assertion that carries it is the
   one after a **confirm** — a build with the sentinel broken offers the duplicates through the
   stepper and writes nothing until she taps, so a blob read before that point is unfalsifiable and
   was deleted for it. One event with a **foreign** UID rides in the same file, because every
   "nothing to import" assertion above it would also pass on a build whose import is simply broken.
7. **`'scrubpay-swaps'` is a live md5 salt** deriving `poster_key` in the deployed `swap_board()`
   function. It is the swap board's anonymity model, not a string — **and, as of 2026-09-13, a
   known-broken one** (`security-00`, critical): the hash's other inputs are readable by any
   `authenticated` member (`swap_members.user_id`, `swap_groups.created_by`) and the salt is a
   constant in a public repo, so one select plus md5 maps every key on a board to a uuid. The
   invariant still holds — rotating the salt breaks the reveal linkage without fixing the leak; the
   fix is the hardening session in `BACKLOG.md` (revoke the grants, then a per-group secret read
   inside `swap_board()`).
   ↳ **Detect** none, and nothing in this repo *can* see it — the salt lives in the deployed Postgres
   function, not in `index.html`, so `check_build.mjs` is blind to it by construction; the
   reversibility was found by a council lens reading the grants, not by any probe. **Blast**
   rotating it re-derives every `poster_key`, silently breaking the identity linkage the reveal step
   depends on and changing the anonymity model with no visible error; leaving it as is leaves every
   board pseudonymous to a lazy colleague and transparent to a curious one. **Verify** the swap-UI
   standard in `docs/swap-board.md`; `rls_audit.js` — **not in git**, so currently unreproducible —
   and when it is ported, two new probes: as a member, selecting `user_id` from `swap_members` and
   `created_by` from `swap_groups` must both be denied.
8. **The publish set is load-bearing** (`cp … _site/` in `deploy.yml`): `index.html`,
   `pdf.worker.min.js`, `privacy.html`, `ops.html`, `CNAME`. Pages reads the custom domain from `CNAME` in the
   deployed artifact, so a deploy without it knocks the site off badgebudget.com. `privacy.html`
   backs the URL on the Google OAuth consent screen — drop it and `/privacy.html` 404s, which breaks
   consent-screen publishing and leaves the app with no reachable privacy notice. `ops.html` joined
   the set 2026-09-13; because it ships to a public URL, `check_build.mjs` also asserts it carries
   a live `noindex`, ships no key granting more than `anon`, hands no string to the HTML parser
   (every string it renders was typed by the public into a feedback box), and is not referenced
   from `index.html`.
   **Three of those four were whole-file substrings until 2026-11-29, with ZERO deliberate breaks
   between them** — every `[8] ops.html …` row in the meta-test belonged to the sink walk — so
   three clauses on a published page had never been negative-tested in either direction. Measured
   before the rewrite, **three realistic edits left the gate printing `All 21 mechanical checks
   passed`**, and the first is the only clause in this invariant that is a breach rather than a
   weakened layer: **the anon key swapped for a real-shaped `service_role` JWT**. A Supabase
   service key is a JWT — `header.payload.signature`, base64url — so the string `service_role`
   lives in the *payload*, base64-encoded, and **never appears in the file**; `/service_role/`
   matched nothing, and the clause could only ever have caught someone typing the words out. A
   shipped service key bypasses RLS outright, so anyone who views source on a published page
   reads and writes every row of `user_data` — every real nurse's whole pay history. The second:
   the **robots meta commented out**, which the old `/name="robots"[^>]*noindex/` read as live,
   verbatim — Invariant 1's break (c) in a second file. The third: an `sb_secret_…` key,
   Supabase's current key scheme, which is not a JWT at all, so no widening of the literal
   reaches it.
   **And four behaviour-neutral edits turned it RED**, which is the half that gets a check
   weakened by whoever meets it: the robots meta's attributes **reordered**; the same tag
   **single-quoted**; a **comment in `index.html` mentioning `ops.html`** (writing this very rule
   down, in the file it is about, failed the gate — with a message accusing the app of linking to
   the console); and **a comment in `ops.html` warning *never paste a `service_role` key here***,
   which failed the clause it was warning about.
   All three are read rather than grepped now, and the summary prints what was read
   (`robots: noindex+nofollow; 1 key: JWT role=anon; 14 app refs, none to the console`). `noindex`
   is resolved from a real `<meta>` tag **with HTML comments stripped first**, any quoting and any
   attribute order, with `content` split into directives — and a robots meta also carrying `index`
   or `all` fails, because a contradictory pair is resolved by the crawler rather than by us. Every
   credential-shaped token is **classified**: a JWT's payload is decoded and its `role` claim must
   be `anon`, `sb_publishable_…` passes, `sb_secret_…` fails, and a JWT whose payload cannot be
   decoded **throws** — a key this check cannot classify is not a key it has cleared. The literal
   `service_role` is still rejected, but as a **string literal in the parsed script** rather than
   anywhere in the bytes. And `unlinked` keeps both halves: the app's tags are walked for an
   attribute resolving to the console, **and** its two inline scripts for a string literal naming
   it, so `window.open('ops.html')` is still caught — the old substring's one real strength — while
   prose about the rule is free. Walks 25 → 27; parses unchanged at 4. **No live defect**: the page
   ships the anon key, carries its noindex, and the app references it nowhere, so this is a
   regression guard like §54 and §62, not a fix. **Thirteen deliberate breaks** (one per `must()`,
   plus a second shape of the one the commented-out and deleted tags share) and **four GREENS**,
   each of the four a measured false positive of the substrings replaced.
   **That third clause was a regex over ONE spelling of one sink until 2026-11-21**, and it
   printed `no innerHTML` while CLAUDE.md printed "never assigns `innerHTML`": the test was
   `!/\.innerHTML\s*=/.test(ops)`. Six realistic edits were measured against it before anything
   was written and **all six left the gate printing `All 21 mechanical checks passed`** —
   `n.innerHTML += text` (one character past the regex, and the likeliest edit on this page:
   appending a row), `n.outerHTML = text`, `n.insertAdjacentHTML('beforeend', text)`,
   `n['innerHTML'] = text`, `document.write(text)` and `Object.assign(n, {innerHTML: text})`. The
   page's own header states the property the clause was standing for — *"NOTHING HERE IS TRUSTED
   TO BE SAFE TO RENDER AS HTML. Every value that came out of the database was typed by a member
   of the public into a feedback box."* It is now a **walk** of every inline `<script>`, parsed,
   over four detectors: an assignment to a sink property under **any** operator, a call to a sink
   method, a sink as an object key (`Object.assign` reaches the same setter with no assignment
   expression anywhere), and a **bare** sink name as a string (a computed property is
   unresolvable by shape, so the name is caught instead — anchored, so a sentence mentioning one
   is not a hit). Plus two anti-vacuity floors: no inline script found **fails**, and a walk that
   resolves zero property assignments **fails**, because the regex it replaced would also have
   passed a page with no script at all. The blast radius is Invariant 2's own arriving by the one
   door nothing covered: `ops.html` is same-origin **on purpose** so it can borrow the app's
   session, so script injected here runs in the origin holding `user_data` and the auth token,
   its two readers are the two admins, and the injected string is attacker-supplied **by design**
   — anyone on the internet can POST to `feedback`. No live sink was found; the page renders
   through `textContent` today, so this is a regression guard like §54 and §62, not a fix.
   The tempting repair — widen the regex to the other sink words — is **red on today's clean
   page**, which already says "never innerHTML" in a comment on the very line being guarded;
   two GREENS in `scripts/test_check_build.mjs` pin the subtler version of the same mistake (a
   grep that strips `//` comments first is green today and red on an ordinary block comment or a
   visible note). Scope is `ops.html` deliberately: `index.html`:748–749 writes
   `splash.innerHTML` on purpose, with its own `esc()` helper, for the boot watchdog's error
   screen. Eight deliberate breaks, one per detector and one per floor, falsifiable in both
   directions.
   **A ninth break joined it 2026-11-23, and it guards a property the page had no check for at
   all:** `ops.html`'s script is parsed as **plain JavaScript**, with no `jsx` plugin. That is a
   guard, not an implementation detail — the console's only remote script is supabase-js, so it
   loads **no Babel**, and a JSX element in there is a `SyntaxError` the two admins' browsers hit
   at load, after which the inbox renders nothing. This page has no suite of its own and the
   harness only republishes a copy of it, so the gate is the only thing that would ever say so,
   and the failure is rethrown with what it means rather than leaving Babel's bare parser message
   in the row. It was unreachable before the shared-AST walk: every walk ran `presets:['react']`,
   so JSX here *parsed* and the gate passed. Negative-tested against the repair that makes the
   message go away — add the `jsx` plugin and the break passes a deliberately broken tree
   (measured 2026-11-23, 103 / 1).
   ↳ **Detect** derivable but unwatched — a missing `CNAME` takes the site off the domain within one
   deploy and `events` goes silent; nothing watches for that silence. **Blast** total outage on
   badgebudget.com; a missing `privacy.html` 404s the consent-screen URL. `ops.html` ships to a
   public URL, so its six page-level assertions are defence in depth behind the real gate
   (`is_ops_admin()` in Postgres) — except the `service_role` one, where a shipped key bypasses RLS
   outright and is a breach, not a weakened layer. **Verify** `check_build.mjs` derives the set
   from the workflow and asserts it exactly in both directions, asserts that the staged directory
   is the one the Pages step uploads, and runs the six ops-console checks, then
   `curl -sI https://badgebudget.com/index.html?cb=N` per the `ship` skill.
   **The set is DERIVED from `deploy.yml` since 2026-11-28, and the gate now also reads what is
   UPLOADED — which is the half it never had.** The check was `/cp CNAME _site\//` plus two more of
   the same shape plus one anchored `matchAll`, so it answered "are these five `cp` lines still
   here?" and could answer neither "are these all of them?" nor "is `_site` what ships?" Those are
   one question — what does badgebudget.com serve? — and the second half is the dangerous one:
   **`path: '_site'` on the upload step changed to `path: '.'` publishes the entire repository**,
   `BACKLOG.md` and `CLAUDE.md` and `docs/cos/` and `supabase/migrations/` and
   `scripts/ops_gate_probe.sql` included, with all five `cp` lines untouched and the gate printing
   `All 21 mechanical checks passed`. Nothing else here can see it: no suite drives `deploy.yml`
   (`buildScratch` copies pages by name), and `deploy_watch.mjs` hashes the five known files, so it
   reads `LIVE` while the whole repo is served beside them. Seven of eleven measured edits passed
   the old clause — that one, the path pointed at `docs`, `echo > _site/robots.txt`, `cp -r docs
   _site/` (the regex needed exactly one token between `cp` and `_site/`, so it never saw the line),
   a copy into `_site/legal/`, a deleted `path:` key (which defaults to the repo root) and the
   upload step deleted outright. **And two behaviour-neutral edits turned it RED**, both live
   defects rather than hypotheticals: `cp -v index.html _site/`, and consolidating the five
   near-identical lines to `cp index.html CNAME _site/` — which printed *"CNAME dropped from the
   publish set — the site falls off badgebudget.com"* about a line that copies CNAME, the same
   false-accusation shape as Invariant 4's old clause and the 11-26 `/* viaBeacon */` row. Both also
   broke the sibling published-link check, because it held a **second copy** of the same regex;
   there is one derivation now and both checks read it. What is asserted: the staging script is
   found (exactly one, anti-vacuity if none), **every command in it is classified** — a `cp`
   publishes each source at its basename, `mkdir _site` publishes nothing, and anything else
   **throws**, which is what catches a redirect, an `rsync`, a `mv` or a glob — each copy must land
   at the top level of `_site` under its own name, the resolved set must be exactly the five files,
   and the Pages step's `path:` must be that same directory. `jobs:` is parsed to do it, which
   Invariant 9's reader deliberately refuses, so this is its own reader over the shared tokeniser,
   scoped to `steps:` and within a step to `name`/`uses`/`run`/`with`. A quoted, unquoted or
   trailing-slash `path:` all read the same; a flag, a reorder and a multi-source `cp` are all free.
   No live defect — the workflow is correct today, so this is a regression guard like §54 and §62,
   not a fix. Eleven deliberate breaks and six GREENS in `scripts/test_check_build.mjs`,
   falsifiable in both directions and both measured: neuter the derivation and all eleven breaks
   stop failing while all six GREENS stay green; restore the old regex and seven of the eleven pass
   a deliberately broken workflow while **exactly** the two false-positive rows go red.
   **A third question joined the gate 2026-11-11: is the set SUFFICIENT?** The exact-set check
   says what ships; it never said whether what ships is enough for what the pages *reference*. A
   same-origin link to a file deploy.yml does not copy is green in the gate, green in CI, drivable
   in the harness — `buildScratch` copies pages by name, so the test rig publishes what the deploy
   does not — and a 404 only on badgebudget.com. `Published pages link only to published files`
   walks every `href`/`src` in every published HTML page against the set derived from deploy.yml,
   fails on a dynamically built attribute (a tag walk cannot resolve one; that is intended
   friction, not a gap) and fails on a page that yields no attributes at all. Adding a file to the
   publish set takes **two** edits in one commit — the `cp` line and `expected` in the gate — and
   nothing said so until this check named it in its failure message.
9. **No `main` branch.** `claude/migrate-to-github-deploy-3F5RD` is the de facto default and deploy
   branch, deliberately in the workflow's push triggers. Add `main` to the triggers *before* removing
   it, never in the same commit — removing it first stopped all deploys once.
   **The gate READS those triggers since 2026-11-24; before that it grepped for the branch name
   anywhere in the file and printed the word `present`.** The check was one unanchored
   `deploy.includes('claude/migrate-to-github-deploy-3F5RD')` — the same shape as Invariant 4's
   clause before 2026-11-22, a substring standing in for a structural property and reporting a
   word that reads like a verdict. Measured against it before anything was written, **five
   realistic edits that stop every deploy left the gate printing `All 21 mechanical checks
   passed`**: the branch line **commented out** (`# - claude/…`, the likeliest edit of the five —
   commenting a YAML list entry is how anyone cautiously "removes" one, and the comment directly
   above it in this very file instructs the reader to *"Remove it from this list once work is
   merged into main"*); `branches:` turned into **`branches-ignore:`**, where the name is still
   present and now explicitly EXCLUDED, so the gate reported a branch as triggering a deploy
   while the workflow said the opposite — the only one of the five that fails **open** in the
   dangerous direction; `push:` turned into `pull_request:`, so a merge stops deploying while
   every PR still runs the job; a `paths:` filter no publish-set file matches; and the whole `on:`
   block gutted to `workflow_dispatch:` with the name surviving in a job-level `if:` — which is
   precisely what the old `includes()` keyed on. Only the sixth, deleting the line outright, was
   caught, and that is the one case the clause was written for.
   The `on:` and `concurrency:` blocks are **parsed** now, so a comment is not an entry,
   `branches-ignore` is not `branches`, and `pull_request` is not `push`. `jobs:` is deliberately
   **not** descended into — it holds sequences-of-mappings and `run: |` block scalars this check
   makes no claim about, and a first draft that parsed the whole file went **red on the real,
   unedited workflow** for exactly that reason (pinned as a GREEN, so the mistake cannot come
   back). Anything unresolvable **throws**: there is no substring fallback, because a check that
   shrugs at a workflow it cannot read is the hole being replaced, so an `on:` block written in a
   form this cannot parse gets classified on purpose. A `paths` filter is the same intended
   friction the publish set and the storage-key set take.
   **A fourth clause joined it, and it is a property NOTHING in this repo had ever read:**
   `cancel-in-progress: true` on the `pages` concurrency group. The owner set it by hand on
   2026-10-09 (`f1aa7a6`, #162) to end the four-night Pages stall, and CLAUDE.md → Deployment
   records it as *"a standing property of this repo's deploy path"* and as *"Invariant 9's blast
   shape arriving by a different door"* — yet it existed only as one word in `deploy.yml`, read
   by no script, no suite and no watch. Flipped back to `false`, one stuck run again blocks every
   deploy behind it **forever**, which is the 2026-10-06→09 outage exactly: 72 hours, nine merged
   green commits unshipped, cleared only by the owner cancelling a run by hand. No live defect
   was found — the workflow is correct today — so this is a regression guard like §54 and §62,
   not a fix. **Sixteen deliberate breaks** in `scripts/test_check_build.mjs` — fifteen of them new, at
   least one per each of the check's fourteen `must()` calls — plus **eight GREENS**, falsifiable
   in both directions and both measured: neuter the check and all sixteen breaks stop failing
   while all eight GREENS stay green (measured 2026-11-24, 0 breaks still red, 8/8 green).
   ↳ **Detect** derivable but unwatched — deploys stop while pushes keep succeeding, so nothing fails
   loudly; the signal is an empty Actions tab, and `deploy_watch.mjs` sees it only *after* a merge
   has already failed to ship. **Blast** everything merged after that point sits
   unshipped while looking merged. **Verify** `check_build.mjs`'s `[9]` check, which since
   2026-11-24 parses the workflow's `on:` and `concurrency:` blocks rather than grepping the file
   for the branch name, and prints what it read instead of `present`; confirm a run actually
   appears in Actions after the merge.
10. **Fetch before touching the deploy branch.** Fresh checkouts are shallow and have been seen 14
    commits behind origin. Always `git fetch origin claude/migrate-to-github-deploy-3F5RD` and branch
    from `origin/…`, never from the local ref.
    ↳ **Detect** none — a stale branch is a valid branch, so the PR merges green while quietly
    reverting recent commits. **Blast** up to N commits of other people's work reverted on merge; 14
    observed. **Verify** `git merge-base --is-ancestor origin/claude/migrate-to-github-deploy-3F5RD
    HEAD` before you push. UNCHECKED in the gate.
11. **Don't delete `claude/clause-md-review-9tqlj8`** (the nightly's working branch) or the head of any
    open PR. Merged heads are fair game (see Open items for the current list).
    ↳ **Detect** none — a deleted branch is noticed only the next time something needs it, which for
    the nightly is the next 04:0x ET run. **Blast** deleting the nightly's branch stops the loop
    silently; deleting an open PR's head closes the PR and loses the work. **Verify** cross-check
    `git branch -r` against open PRs before any delete. UNCHECKED in the gate.
12. **URL Forwarding stays OFF on badgebudget.com at Porkbun** — it overrides the A records entirely.
    ↳ **Detect** none — registrar state sits outside every check in this repo, and the failure
    presents as a Pages problem. **Blast** total site outage; the A records are ignored wholesale.
    **Verify** `dig +short badgebudget.com` → the 4 GitHub Pages A records, and
    `curl -sI https://badgebudget.com` → 200 from Pages, not a 301 to a Porkbun redirector. UNCHECKED
    in the gate.
13. **The iCal feed URL is a bearer credential.** It lives only in `ical_subscriptions` (owner-only RLS,
    no `anon` grants), **goes when she clears her data** — `clearAll` deletes that row, and deletes it
    **before** `signOutClient()`, because owner-only RLS refuses a delete issued after the session is
    gone and refuses it *silently*; guarded and timed out so a failure can never block the sign-out
    and reload (2026-11-02, pinned by `tests/smoke.mjs` §56, which asserts the op order and not just
    the call) — is absent from `serializeState` so it never enters the `user_data` blob (which
    is exported, mirrored to localStorage and echoed by the sync poll), never goes into `events`, and
    is never logged by `ical-proxy`. The parser stores dates, times, hours and UIDs — never titles. It *reads* `SUMMARY` once, at
    parse time, to set the boolean `offHint` (time off vs. shift), and keeps nothing else from it.
    ↳ **Detect** none, and a leak is silent by construction — nothing observable changes when a bearer
    credential escapes. **Blast** anyone holding the URL reads the nurse's whole calendar
    indefinitely; the only revocation is the calendar provider reissuing it. **Verify** `check_build.mjs`'s
    `[13]` check gates three clauses mechanically. Since 2026-10-26 the first two: it parses
    `serializeState` as an AST and fails on any key matching `/ical|webcal|feed|basic\.ics/i` — and
    fails if it cannot *find* `serializeState`, so a renamed serializer can't turn it into a pass by
    omission — and it fails on any `console.*` in `ical-proxy`, because the next edit to that file
    is the likeliest one to add a debug log (the first-call `422` is still unexplained). Four
    deliberate breaks plus a false-positive control, measured. **Since 2026-10-29 the third:
    the parser keeps no titles** — the clause whose promise was made twice in prose (here, and at
    `index.html`:~1145, "read HERE and only here, reduced to this one boolean") and held by
    nobody. Four assertions, because there are four separate ways it dies: the per-event object
    pushed by `parseICSSchedule` may carry only `dateKey`/`start`/`hours`/`uid`/`offHint` (a new
    key is intended friction, added on purpose); a text-bearing VEVENT property —
    `SUMMARY`/`DESCRIPTION`/`LOCATION`/`COMMENT`/`CATEGORIES`/`CONTACT`/`ATTENDEE`/`ORGANIZER` —
    may be read *only* inside an `icsLooksOff(…)` argument, so **hoisting it into a local fails
    before anything stores it**, which is the shape the edit actually takes; `icsLooksOff` must
    return a boolean-valued expression, because `offHint` IS stored and `return title` would ride
    the whitelist unchanged; and both functions must be **found**, so a rename cannot make it a
    pass by omission. Five deliberate breaks, one per assertion, each measured to fail `[13]` with
    its own message. The blast path is (a)'s from the other end: a parsed event becomes a shift,
    and a shift is in the blob that is exported, mirrored and polled. **The other two clauses stay
    UNCHECKED in the gate**: the table's owner-only RLS and absent `anon` grants, and the absence
    from `events` — which has the runtime redaction below rather than a gate.
    `tests/smoke.mjs` §33 covers the outgoing keepalive
    body at runtime; the gate covers the one source every write path shares, including the `.json`
    export, which nothing scanned before.
    **The RLS clause got a nightly READ on 2026-11-13, which is not a gate and must not be
    described as one.** `scripts/access_watch.mjs` reads the production catalog and fails LOOSE if
    `ical_subscriptions` loses row security, gains a policy that is not `auth.uid() = user_id`,
    loses one of its four, or picks up any grant reaching `anon` — including via `PUBLIC`. It ran
    for the first time on 2026-11-13 and the clause **holds**: RLS on, four owner-gated policies,
    and `authenticated` is the only role in the ACL, so even a broken policy would meet a table
    `anon` cannot address. That is the first time anything in this repo established it. It stays
    UNCHECKED in `check_build.mjs` on purpose — the gate parses files and cannot see a deployed
    database — so the roll-call still says "13: RLS and events are not".
    **The `events` clause got a mechanism on 2026-10-28, and it is a redaction rather than a
    gate.** It had been held at exactly ONE call site: `icalFailureDetail` whitelists the proxy's
    error code to a snake_case token (§24 pins that thoroughly), but that helper guards one
    `console.error` — and the boot script mirrors **every** `console.error` in the app into the
    error ring buffer, which `flushClientErrors` ships to `events` as a `client_error` row. So the
    clause rested on every present and future console.error formatting its arguments carefully, and
    one debug line (`console.error('sync', url)`) would have put a bearer credential in a shared
    table permanently with nothing observable changing. `redactUrlPaths` now sits beside
    `redactMoney` at that choke point — one place, every path, the same shape `serializeState`
    carries for the blob half. **A URL keeps its scheme and host and loses its path, query and
    fragment**: the host is the whole diagnostic value of these rows (a blocked CDN script is
    Invariant 2's only live signal), and the path is where the secret lives. Deliberately **not**
    applied to the ring buffer itself — `scrubpayErrors` is her own localStorage (Invariant 5)
    holding a URL she typed into Settings, and the watchdog's "Copy error log" hands her that
    buffer verbatim for a bug report. **No live leak was found**: no `console.error` in the app
    formats the feed URL today, so this is a regression guard on a silent-by-construction
    invariant, not a fix for an observed escape. Pinned by `tests/smoke.mjs` §54, off the real row
    the app hands the client rather than a helper's return value, and **falsifiable in both
    directions** — four measured breaks: dropping the scrub (7 fails), over-redacting the host away
    (4), dropping the money scrub (1), and matching only `https?:` so `webcal:` slips through (5),
    which is the realistic one, because `webcal://` is what NurseGrid actually hands out.

**What this shape surfaced (2026-09-13).** Filling in `Detect` for all thirteen showed that only #4
has a live production signal; #8 and #9 have one that exists in the data but nothing watches. The
other ten fail silently. Detection, not remediation, is the thin layer here — a plan for fixing a
break is worth nothing against a break nobody sees, and the 47-day sync outage is the proof.

## Architecture — the rules (mechanisms and history: `docs/project-notes.md` → Architecture)

- **Single file, no build step.** React 18 + Babel standalone, JSX transformed in-browser; keep it
  single-file. Two god components, `App` and `SwapsSheet`. CDN deps are pinned with SRI
  (React/ReactDOM 18.2.0, Babel 7.24.7, pdf.js 3.11.174 with `isEvalSupported:false`, supabase-js
  2.45.4); the `<meta>` CSP must cover every runtime host.
  **That CSP rule is gated since 2026-10-30, in the forward direction only.** SRI asks "is this the
  exact file we pinned?"; the CSP asks the earlier question, "may the browser fetch it from that
  host at all?", and a host missing from it is a *silent total outage* — the script is blocked,
  React or Babel never defines, and Invariant 1's watchdog shows the boot error screen to every
  visitor, which Invariant 1's `Detect` records as invisible (a device that never boots never fires
  `app_open`). `check_build.mjs` asserts every host a **tag** loads from is permitted by the
  matching directive in `index.html` and `ops.html`, that a page with no CSP meta **fails** rather
  than passing by omission, that a Google Fonts stylesheet implies `font-src https://fonts.gstatic.com`
  (no tag names a woff2, and a silent fallback moves the layout — the wordmark has 13px of
  headroom at 320pt), and that **`privacy.html`, which ships with no CSP, fetches nothing remote
  at all** — the property that makes the absence safe.
  **That last clause was a regex over two attribute spellings of one scheme until 2026-11-19**,
  and it printed the word `self-contained` for the whole property. Four realistic edits were
  measured against it and all four left the gate printing `All 21 mechanical checks passed`: a
  `@font-face` webfont through CSS `url()`, an `@import` of a third-party stylesheet, a
  **single-quoted** `<script src='https://plausible.io/…'>` and a protocol-relative
  `<img src="//tracker…/pixel.gif">`. It now walks the content in four clauses — every attribute
  the browser *fetches* (any quoting, any scheme, `srcset` split; `<a href>` exempt, because a
  link is a navigation and not a request), every `url()`/`@import` in a `<style>` block or
  `style=""`, **no `<script>`/`<iframe>`/`<object>`/`<embed>` tag at all** (an inline script has
  no `src` to read and can fetch anything at runtime), and an anti-vacuity floor so an empty page
  fails rather than sweeping clean. A URL is classified by how its value **starts**, never by
  searching inside it: the favicon is a `data:` URI whose payload carries the literal
  `http://www.w3.org/2000/svg`, so a blanket grep would fail on today's clean page and the repair
  anyone would reach for — exempting w3.org — is worse than the hole it closed. No remote
  reference was found; this is a regression guard, not a fix. The reverse direction is deliberately
  **not** checked: `connect-src` carries hosts no tag can reveal and `img-src` is `https:`
  wholesale, so flagging an unused permission would be coverage theatre.
  **The app loads a SIXTH script, from its own origin, and it is gated separately since
  2026-10-31.** `pdf.worker.min.js` is fetched at runtime by pdf.js, and none of the three
  mechanisms above reach it: SRI cannot (a worker takes no `integrity` attribute, and it is not a
  tag at all — it is a string assigned to `GlobalWorkerOptions.workerSrc`), the CSP check cannot
  (it walks tags; this is a URL in JavaScript), and Invariant 8's publish-set check names the
  *file* — nothing in this repo read a byte inside it until 2026-10-31, and nothing compared
  those bytes to the pinned build until `tests/smoke.mjs` §62 on 2026-11-17 (Invariant 2 carries
  that story: the gate's two substring reads are satisfied by the same-version `legacy/build/`
  worker, which differs by 46,448 bytes and left the gate printing `All 21 mechanical checks
  passed`). Four properties, eight
  assertions, one deliberate break each: the worker's embedded version must equal the version in
  the CDN pin (**pdf.js compares them itself and throws** `The API version "X" does not match the
  Worker version "Y"`, so a bumped pin with the old worker beside it kills the paystub reader
  outright — and `paystub_failed` has never fired for any reason, so nothing would report it);
  `workerSrc` must stay a bare filename that is in the publish set (the CSP declares no
  `worker-src`, so `default-src 'self'` blocks a CDN worker **even though `script-src` permits
  that host** — which makes "serve the worker from the CDN instead" the edit that looks right,
  passes every other check, and kills the feature); and `getDocument` must still be passed
  `isEvalSupported:false`, the CVE-2024-4367 mitigation for pdf.js < 4.2.0. That last one is
  load-bearing in a way the pin is not: the CSP carries `'unsafe-eval'` because Babel standalone
  needs it, so the flag is the only thing between a malicious paystub PDF — a file *she* picks,
  the one input this app takes from outside itself — and arbitrary JS in the origin holding
  `user_data` and the auth session.
  **The gate reads this file as it is WRITTEN, not as Babel rewrites it** (2026-11-23). Its ten
  AST walks share one parse per source instead of each running its own
  `Babel.transform(…, presets:['react'])`, which is 6.03s → 2.65s and, more to the point, stops
  the walks seeing 69% synthesized nodes (11,090 CallExpressions after the react preset against
  **3,482** in the source). That preset also made a plugin visitor fire **twice** on anything
  inside a JSX attribute, which is how Invariant 5's check came to print `45 sites` against a
  true 35. The `build` check keeps its real `transform` on purpose and pays the full cost once:
  its whole job is to prove the JSX *transforms* under the exact Babel build the browser loads,
  and a parse-only check there would pass on JSX that parses and then fails to transform in front
  of a visitor.
  **The core is marked, not moved** (2026-10-07): the pure math lives in `/* @core:begin <name> */ …
  /* @core:end */` regions of `index.html`, and `scripts/extract_core.mjs` slices them into
  `supabase/functions/_shared/badgebudget-core.mjs` for Node tests and the MCP gateway. The app stays
  one file with no build step. **Edit a marked region → re-run `node scripts/extract_core.mjs` and
  commit both**, or the gate fails. A marked region may reference nothing outside the core
  (`window`, `localStorage`, `supabase`…); the extractor refuses to emit one that does.
- **Data.** Signed-in → Supabase `user_data`, one `jsonb` blob per user, whole-blob last-writer-wins,
  debounced 500ms, capped at `MAX_BLOB_BYTES` (512KB); anonymous → localStorage. Every array goes
  through `sanitizeData` on load. Cross-device sync is a 15s visible-tab poll guarded by
  `updated_at` + content equality; `applyData(...,{keepPeriod:true})` leaves the viewed period alone.
  **The unload flush rides `keepalive`, not supabase-js** (2026-10-05): an ordinary fetch started in
  a `pagehide`/`visibilitychange` handler is cancelled as the document is discarded — three real
  loads logged `AbortError: Promise was rejected because the browsing context is going away` on
  2026-10-03 — so the flush sends a raw `keepalive` POST (`beaconSaveUserData`) instead. **Invariant
  4 applies to the raw call**: `?on_conflict=user_id` + `Prefer: resolution=merge-duplicates`, or it
  is a plain INSERT and 23505s forever. It cannot ride the anon key (`user_data` is owner-only RLS),
  so the access token is cached in module scope by `rememberAuthToken` — armed at sign-in, re-armed
  on `TOKEN_REFRESHED`, cleared on sign-out; **never read auth state inside an unload handler**.
  Success is unobservable there, so the flush writes the per-user backup **every time**, stamped with
  the `updated_at` it sent: `backupWins` is a strict `>`, so an equal stamp leaves the cloud
  authoritative and the backup wins only when the write never landed. Pinned by `tests/smoke.mjs`
  §33 — which also records one assertion deleted for being unfalsifiable (both clock reads land in
  the same millisecond, so the equality check passed with the fix broken; it is pinned at the source
  instead).
- **A failed cloud load retries, because it used to sink the whole load silently** (2026-10-06).
  `hydratedForUser` staying unset on a load failure is correct — it is what stops default or stale
  state overwriting her real blob — but every write path is gated on it, so the debounced save, the
  unload flush, the 15s poll and the iCal auto-sync all go quiet together and **her edits reach
  neither the cloud nor localStorage**, with no UI saying so (`syncError` is set by a failed *save*,
  never a failed *load*). `Load error: TypeError: Load failed` was 10 of 22 `client_error` rows at
  the 2026-10-06 groom, across 3 real devices. `hydrateWithRetry` awaits attempt 1 and **schedules**
  the rest (`HYDRATE_RETRY_MS`, 1500/4000ms), plus a `visibilitychange` re-attempt
  (`HYDRATE_RETRY_MIN_MS`, 5s). **Never await the retry chain** — `init` holds the splash until that
  call returns and Invariant 1's watchdog replaces the app at 8s. **Never write the per-user backup
  from the failed path** — it would mirror the state hydration failed to replace, win the next load
  by being newer, and clobber her real cloud row. Pinned by `tests/smoke.mjs` §34, which asserts the
  boot bound *causally* (when the splash goes, exactly one attempt has happened) after a stopwatch
  version let a partially-awaited chain through. **When all three attempts fail she is told, since 2026-10-07**:
  one `cloudLoad` state (`null`/`'failed'`/`'retrying'`), a `role="alert"` banner above the
  greeting, and a button calling `hydrateWithRetry`. Deliberately **not** `syncError` — its string
  says "saved on this device", which on this path is false, and its `retrySync` is itself gated on
  `hydratedForUser`, so it would render an affordance that does nothing. `'failed'` is raised only
  by an **exhausted** chain, never the first failure (that flashes a red panel for one 1500ms
  backoff), and only a landed load retires it. Pinned by `tests/smoke.mjs` §35, whose own first
  draft held two unfalsifiable assertions: a transient-blip check that read after the retry landed,
  and a no-sideways-scroll check subtracting `window.innerWidth`, which **grows with the overflow**
  — compare against `clientWidth`.
- **Analytics.** `track(name, props)` → `events`, insert-only. Coarse `snake_case`
  `<surface>_<verb>` names only — **never wage or goal figures**. The onboarding funnel's `ob_*`
  events go through the core's `obEventProps` whitelist (enumerated values only, a `null` is never
  sent), so nothing she types can ride one. `session_end` goes through
  `beaconInsert()` (keepalive fetch), not `track()`, and the row to read is the LAST per load.
  **The four mechanisms that make a visit's ENDING visible are gated since 2026-11-26** — the
  `pagehide` flush reaching `endSession`, both unload senders carrying `keepalive`,
  `flushClientErrors`'s `viaBeacon` branch, and the `ob_step` ref's negative seed. They were held
  by four unanchored regexes until then, and seven of eight realistic breaks passed: an
  `endSession` that exists and is never called, either sender losing `keepalive` alone, and a
  `pagehide` handler that is never registered all printed `All 21 mechanical checks passed`. The
  asymmetry that makes this band matter was read off production on 2026-11-25 — a device filed
  `session_end {n:3}` and has **no other row in the table**, because an ordinary `track()` fetch
  is cancelled as the document is discarded while the keepalive beacon is not. On a short bounce
  the exit row is the only row there is. `check_build.mjs`'s `[events]` unload row reads all four
  from the app script's AST; 18 deliberate breaks and 3 GREENS in
  `scripts/test_check_build.mjs`, measured in both directions.
  `nostore-<uuid>` anon_ids are visits, never returning devices — exclude them from device counts.
  `client_error` is one row per load, money- **and URL-path-**redacted, read-and-clear — a URL in an
  error message keeps its scheme and host and loses its path, query and fragment (`redactUrlPaths`,
  2026-10-28), because every `console.error` in the app is mirrored into that buffer and the iCal
  feed URL is a bearer credential (Invariant 13).
  **Exactly ONE message is dropped before it ever reaches that buffer, and the count matters more
  than the message** (2026-11-03): Babel standalone's code generator `console.error`s a *note* about
  its own output formatting once per load when the inline script passes **500,000 bytes**, and ours
  crossed that at `8e099cb` (#191, live 2026-11-01) — 497,329 → 510,998, and **511,887** today, so
  it is over the threshold permanently and shrinking back under it is not a goal. The note is
  harmless ("deoptimised the styling" = Babel stopped pretty-printing its output; the app runs
  identically), but the mirror is indiscriminate, so from that commit **every load filed a
  `client_error` row** — two reached production `events` (2026-11-02 17:23:15, 2026-11-03 04:04:11)
  from clean first loads with nothing wrong. The cost is not noise, it is that `client_error` is the
  only channel here that fires on a real fault: Invariant 4's 23505s and Invariant 2's blocked CDN
  script surface in it **and nowhere else**, both carry `Detect: none` otherwise, and "a
  `client_error` row exists" had stopped meaning anything. Filtered at the **mirror**, not at
  `flushClientErrors`, so it never enters the ring buffer either — `__copyErrorLog` hands that
  buffer to her verbatim for a bug report. Both halves of Babel's string must match and the prefix
  is anchored at position 0; **never widen it into a prefix test, a substring test or a list**, and
  never add a second entry — a mirror that drops categories of message is how the 47-day sync
  outage stayed invisible, which is the reason this mirror exists. Pinned by `tests/smoke.mjs` §57,
  falsifiable in both directions: six measured breaks, including the mirror muted entirely (the
  direction that passes every leak check in §54 while blinding all of them) and the filter moved to
  the flush (which pins the placement, not just the predicate). The host is kept on purpose: "which host failed"
  is the whole diagnostic value of these rows, and a blocked CDN script is Invariant 2's only live
  signal. Pinned by `tests/smoke.mjs` §54, which fails in both directions.
  **`app_open` says whether the load MINTED its `anon_id` or read one back** (2026-10-12):
  `fresh:true` when minted, **absent** otherwise — never `false`, because months of rows predate the
  key and a null has to keep meaning "not known". `nostore-` only labels the loud failure, where
  storage *throws*; the quiet one (an in-app webview, incognito) lets the write succeed and discards
  it, so one phone filed four plain uuids in the six days to 2026-10-12 while an established device
  on the same user-agent kept its id across five visits. `fresh:true` twice from one `anon_id` is
  the proof its storage is ephemeral, and those loads can be dropped from a cohort instead of
  guessed at from the user-agent. A `nostore-` load is `fresh` too — the flag means "minted on this
  load", one rule rather than two. **`anonIdWasMinted()` resolves the id before reading the flag**:
  props are built by the caller, so without that the flag is `false` on a load where nothing has
  touched `anonId()` yet and every row silently reports a return visit. Pinned by
  `tests/smoke.mjs` §41; this is **half** of the device classifier — harness and crawler rows still
  inflate every activation figure. Full event list and funnel
  queries: notes → Architecture → Analytics.
- **Feedback.** Insert-only for `anon`+`authenticated`; rows carry `kind`, `page`, `user_agent` and
  (since migration 005) `anon_id`, set inside `submitFeedback` so the offline queue carries it.
- **Auth.** Supabase email/password + Google OAuth, **implicit flow, not PKCE** (`security-11`;
  switching is a dedicated session). Google consent screen is **In production**. Testing the sign-in
  wall needs an account that has never signed in.
- **Swap board is deliberately quiet** (Positioning). No new CTAs, no "anonymous" copy until the
  `security-00/01/02` hardening session lands; names are revealed only after every leg accepts.
- **`active:false` on a differential means "don't offer me this", never "stop paying it".** The lit
  chip is always what is priced (`tests/smoke.mjs` §15).
- **Top bar.** The avatar is the only route to Settings and Sign out below 920px — never hide it at
  any width.
- **Calendar sync** never silently rewrites wage-affecting shifts: feed results go through the same
  import stepper. `ical-proxy` is host-allowlisted (Google + `nursegrid.com`, confirmed 2026-09-28).
  **A feed URL is normalized to `https:` in the app before the proxy ever sees it** (2026-09-29):
  `webcal://` and `webcals://` are swapped on the *string*, because `webcal:` is a non-special scheme
  and the WHATWG `protocol` setter refuses to reassign it — Node and Deno enforce that, **Chromium
  does not**, so a browser test of the setter passes while production returns `400`. Never rely on
  the setter; `tests/smoke.mjs` §23 pins both engines.
  **A removal is bounded by the feed's own reach, never by the parser's window** (2026-10-03):
  absence from a fetch means "deleted" only on or after **today**, or earlier than today where the
  feed demonstrably reaches that far (it carries some event on or before that date). The window
  alone was wrong because it starts **60 days back** while a forward-only feed — NurseGrid's
  apparent shape — carries nothing before today, so every shift she had already worked was offered
  up for deletion through the import stepper. The bound is a **union on purpose**: the obvious
  "never remove anything before the feed's first event" is a regression, because cancelling the
  *nearest* shift moves the feed's first event past it and the cancellation would never propagate.
  Being a union is also what makes it provider-independent, so it needed no answer to "how far
  back does NurseGrid publish?" — that question is still open and now gates nothing. Pinned by
  `tests/smoke.mjs` §28.
  **Every sync says how it ended** (2026-10-02): one `ics_sync_result {result, provider}` per sync
  that reaches the proxy — `changes` / `up_to_date` / `empty` / `unparseable` / `failed` — tracked
  from `finally` with `failed` as the initialiser, so a new early return cannot be silent. Before
  it, four of the five states wrote nothing anywhere and a background sync against an unparseable
  feed was invisible forever (Invariant 4's shape in the sync path, and the one branch
  `icalFailureDetail` cannot see). `ics_sync_done` still means **"found changes"**, not "sync
  completed" — don't count it as a success rate. `provider` is on all three ics events now
  (`google`/`nursegrid`/`file`/`null`). Pinned by `tests/smoke.mjs` §27.
  **Field-verified 2026-10-04:** 20 rows in 48h, all `provider:'nursegrid'` — 19 `up_to_date` and
  one `changes`. The foreground re-sync makes `ics_sync_result` the dominant row in `events` from
  here on, so read funnel counts with that in mind.
  **And since 2026-11-16 the sync row says how big the PLAN is, not just the feed** —
  `ics_sync_done {events:N}` is `parsed.events.length`, the size of the **feed**, and it had been
  read as the size of the **plan** (what she is asked to confirm) in six places across this file
  and `index.html`. They are different sets, and the one production load carrying both numbers
  disproves the substitution: `events:127` on 2026-10-10 against an `ics_import_done
  {shown:6, skipped:46}` the same morning — **52 items, not 127**, because 75 of the feed's events
  were already known and unchanged and never reached a card. The plan can also **exceed** the
  feed, since a removal is a shift the feed does not carry at all. So every judgement about how
  heavy the stepper is — the thing the 10-21 banner switch and the 10-22 stepper switch were both
  designed around — was made off a count of the wrong set, and nothing in `events` could tell a
  3-change sheet from a 109-change one. The row now carries `pending` (the variable the code
  already computed and threw away), `cards` (how many classify cards she taps through — groups
  collapse same-shape events, which is the figure the "one copy per group" note needed),
  `classify`, `updates` and `removals`, with **`pending === classify + updates + removals`** so a
  reader can check the row against itself. `events` is deliberately unchanged: months of rows are
  keyed on it meaning the feed. Counts only — no title, no URL, no date, no wage figure
  (Invariant 13 + the analytics rules). Pinned by `tests/smoke.mjs` §61, whose fixture is built so
  **no two of the six counts coincide and `pending` (9) exceeds `events` (4)** — a build reporting
  the feed count under `pending` then fails on magnitude, not merely on identity. 17 assertions,
  eight measured breaks; the four rows with no independent break are named as controls rather than
  counted as clauses.
  **The feed re-syncs on foreground, quietly** (2026-10-01): the cold-load sync runs once per page
  load, and a phone never page-loads, so a `visibilitychange` re-sync was added — throttled to
  `ICAL_RESYNC_MIN_MS` (10 min) and **quiet**, parking the plan in a banner rather than opening the
  import stepper. Never make it a modal: it fires when she returns to the app. The cold-load sync
  still opens the stepper. Pinned by `tests/smoke.mjs` §25.
  **And "Not now" on that banner means "not this", not "ask me again in ten minutes"**
  (2026-10-10): quiet was never the whole problem. Dismissing the banner cleared its state and
  remembered nothing, so the next foreground re-sync rebuilt the identical plan from the identical
  feed — the one real NurseGrid account declined the same plan **three times in 47
  minutes of one page load** (its feed carried 127 events; how many of those reached a card was
  not recorded until 2026-11-16 — see *the sync row says how big the plan is* below), with zero `ics_import_done`, while hand-editing shifts in the gaps
  (135 → 112). `icsPlanFingerprint` digests every field the stepper would write (uid, dateKey,
  hours coerced, start, time-off flag, and which bucket) and sorts it, so neither feed order nor
  `Object.keys` order can move it; a match tracks `ics_resync_suppressed` and stays silent.
  **Never widen that into a mute** — anything differing by one field must raise the banner again,
  because a suppressed removal leaves a cancelled shift inflating her estimate, and `"Review"`
  clears the memory (looking is not declining). `ics_sync_result` still says `changes` on a
  suppressed sync: the five-state contract is about the feed, not the UI, so `found + suppressed`
  is how often the feed differed and `found` alone is how often she was asked. The memory is a
  ref, not localStorage, on purpose: a cold load opens the stepper anyway. Pinned by
  `tests/smoke.mjs` §37.
  **And she can turn the automatic half off entirely** (2026-10-16): a Settings switch, *Only sync
  when I tap "Sync now"*, backed by `syncManualOnly` in the blob, default `false`. When on, neither
  automatic door opens — the once-per-load cold sync and the `visibilitychange` re-sync both stand
  down — while "Sync now" and the saved link are untouched, because this is a **preference, not a
  disconnect**. The guard sits inside `runIcalSync` (`if(!manual && syncManualOnly) return`) as
  well as in both callers, so a future auto trigger cannot quietly reintroduce the behaviour.
  **Never gate the `manual` path with it** — a version written `if(syncManualOnly)` swallowed
  "Sync now" too and turned the setting into a broken sync. No `ics_sync_result` row: a sync that
  never started is not one of the five outcomes; the skip is `ics_autosync_off`, one row per load
  rather than per foreground return. The field is deliberately **not** named `ical*` — §33's
  Invariant 13 check scans the whole outgoing blob for `/ical|webcal|basic\.ics/i` and the guard is
  worth more blunt than the name is worth tidy. The Settings copy is conditional for the same
  reason the labels in §26 are asserted off the DOM: it used to promise unconditionally that
  BadgeBudget "checks it each time you open the app", which the switch makes false. Courtney asked
  for this twice in 28 hours, the second time **39 seconds** after a cold-load sync re-proposed the
  plan off a 126-event feed she had already declined. Pinned by `tests/smoke.mjs` §46.
  **And the switch is offered on the re-sync banner, because she never found it in Settings**
  (2026-10-21): it shipped 10-16 under the iCal section, and her first three loads after it —
  2026-10-20 20:15, 22:26 and 23:02 UTC — were three more `ics_sync_result {changes}` carrying 125
  events each, with zero `ics_import_done` (last fired 10-10) and **`ics_autosync_pref` at zero
  rows from any device, ever**. So the banner that is asking now carries the answer: a third,
  quieter affordance under "Review" / "Not now", worded **identically to the Settings switch** so
  she meets one setting and not two. It sets the same `syncManualOnly` and fires the same
  `ics_autosync_pref`, with `src:'banner'` — a row with **no** `src` came from Settings. It
  deliberately does **not** fire `ics_resync_dismissed`: that row is the complaint proxy this whole
  thread was read off (she dismissed at 08:54:05 on 10-14 and filed *"it keeps asking me to
  approve"* 81 seconds later), and a tap meaning "thank you, stop" is the opposite of one meaning
  "ask me again". **Never let it replace "Not now"** — "not this plan" is the common answer and
  must stay the easy one. The import stepper (the cold-load door, 2 of her 3 loads) does **not**
  carry it yet; that is a separate surface and `BACKLOG.md` → P1. Pinned by `tests/smoke.mjs` §50,
  whose own first draft aborted the run instead of failing when the button was removed — the
  regression it exists to catch — because a locator matching nothing times out at 30s.
  **And since 2026-10-22 the import stepper carries it too, which is the door that actually
  matters** — the banner fired on **one** of her three 10-20 loads; the other two were cold loads,
  and a cold load opens the stepper by design, so on two thirds of her visits she met the confirm
  sheet for a 125-event feed with no way to stop the asking. Same wording, same `syncManualOnly`, same
  `ics_autosync_pref` with `src:'stepper'`. Two properties are load-bearing and pinned, not
  incidental: it renders on the **confirm card only** (on the classify cards it would be one copy
  per group, and the group count for her feed was unknowable until `cards` shipped 2026-11-16),
  and **it does not dismiss the sheet**. That second one is
  where it deliberately differs from the banner's copy: the banner's job is "ask me later", but
  this sheet's plan may hold changes she wants, so a tap meaning "stop asking" must not also throw
  the plan away — it sets the preference, acknowledges itself in place, and leaves Confirm working.
  It sits below the primary row and is narrower than it, because a mis-tap on the sheet that
  confirms wage-affecting changes is the one real risk here. **That reasoning was right and the
  SEAM went unmeasured for 59 days** (fixed 2026-12-20, §87): `.sheet button.opt` began at exactly
  `Confirm`'s bottom edge, gap **0px**, with its own `padding:6px 0 0` inside its hit area — so a
  real `mouse.click` 8px below `Confirm` filed `ics_autosync_pref {manual:true, src:'stepper'}` at
  **both** widths, not just at 320, because Confirm's left 46% overlaps the opt's x-span at 390 too.
  **And "below the primary row" turned out to be the one slot that cannot be made safe**, which
  that build's blind eval found and which is why this control now sits **above** it: every classify
  card in the stepper puts its primary button at the identical rect (591-640 at 390, 495-544 at
  320), and the opt-out was the sheet's bottom-most element, so it landed in exactly that band —
  **30/45 of the previous button's face at 320** — and a real click at `Review`'s own centre fired
  the preference. A margin cannot reach that (the control is pinned above the sheet's bottom
  padding, so `margin-top` only moves `Confirm`), so the order is the fix: `Confirm` is now the
  bottom-most control on every card and a carry-over tap confirms the import she came to accept.
  The 14px guard sits on the block's **lower** edge; **padding buys nothing here, because padding is
  hit area**. Never put this control back below the primary row, never close the seam by moving or
  enlarging the control itself, and never pay for it out of `Confirm`'s own size — the space comes
  from the sheet's headroom, which this card had 190px (320) and 298px (390) of. The banner's copy
  had the identical 0px seam under `Review` and took the same fix, keeping `margin-top` because it
  is a single card with no card-to-card transition. Offered only when a feed subscription
  exists — a file import has nothing to stop. Pinned by `tests/smoke.mjs` §51, whose own first
  draft repeated §50's mistake one layer down: the dismiss-on-tap break printed a single failure
  and then **aborted** on a detached-locator timeout, so the sheet-open check is captured once and
  guards every read after it.
  **The sync is now offered, not just available** (2026-10-01): it shipped 2026-09-03 and lived at
  the bottom of Settings behind a label that assumed a feed URL was already in hand — the owner's
  own first real sync took a hand-held walkthrough. A home-screen card ("Want to sync your
  NurseGrid calendar to load shifts?") opens a sheet carrying NurseGrid's six steps **in
  NurseGrid's own on-screen wording** (`Enable Calendar Sharing` → `Generate Nursegrid Calendar
  Feed` → worksite toggle → `Share` → `Copy`), with its own paste field wired to the same
  `onSaveIcalUrl` handler Settings uses. **The labels are the feature** — a rewrite into friendlier
  copy is a regression, which is why `tests/smoke.mjs` §26 mounts the sheet and asserts them off
  the rendered DOM rather than grepping the source. **No screenshots**: the publish set is exactly
  five files (Invariant 8), so an image would have to ride inline as base64 inside the file every
  visitor downloads, to illustrate a sheet most of them never open. The card is gated to a
  signed-in nurse with no subscription yet and one "Not now" retires it on that device
  (`scrubpay_ical_cta_dismissed` — cosmetic, deliberately not in the synced blob); Settings keeps
  the same walkthrough reachable for anyone who waved it off.
  **Time off defaults to "Not a shift"** (2026-10-03): NurseGrid puts vacation and unavailable
  days in the same feed as shifts, often as 24-hour blocks, and the stepper used to pre-select every
  card as a paid shift — Courtney's first sync priced 13 of them, 312 phantom hours. An entry that is
  all-day, ≥20h, or titled like time off (`ICS_OFF_TITLE_RE`; "holiday" deliberately excluded) now
  defaults to "Not a shift" on its own card. A default, not a filter: she still sees every card.
  Pinned by `tests/smoke.mjs` §29.
  **That default is forward-only, so the already-imported ones get a repair path** (2026-10-04):
  `longSyncedShifts` re-finds them from the *saved* blob — titles are never stored (Invariant 13)
  and `allDay` is not a field on a shift, so **duration is the only signal that survives an
  import**, at the same 20h floor and scoped to `icsUid`-bearing shifts so a long day she typed in
  herself is untouched. A dashboard card appears only while suspects exist and opens a sheet where
  "Not a shift" makes exactly the stepper's two `skip` writes (drop the shift, remember the uid in
  `icsIgnored`). **Never add a "remove all"** — a batch button on a list she has not read deletes
  shifts she actually worked. It shipped because the 10-03 claim that her 13 were "cleaned up by
  hand" was **false**: both her devices still reported `session_end {shifts:165}` eight hours after
  #145 deployed. Pinned by `tests/smoke.mjs` §32.
  **And "Not now" on that card means "not these entries", not "never show me this again"**
  (2026-12-05): it wrote `'1'` and the card's condition read that flag, so one tap muted the card
  for good — and the card is the **only** call site of `setShowLongReview(true)`, so the sheet
  became unreachable, with no route from Settings and no reset in `clearAll`. The key holds the
  **uids** she waved off now (`longUnseen` is what raises the card; the copy still reports the true
  total and the sheet still lists every suspect, because a kept 24h entry is hers to keep and
  should never hide a new one). The old `'1'` is absorbed into that set on the first load that
  **knows** her suspects — guarded on a non-empty list because `shifts` is empty on the first
  render, which is measured and not assumed: drop the guard and the harness's own anonymous device
  is re-nagged. The cost of that guard is its mirror — a legacy device with no suspects left keeps
  the flag, so the next batch is absorbed silently and the card returns on the batch after. One
  missed prompt against a nag on every load, and both strictly better than a mute. **Never widen
  the dismissal back into a flag**, and never make it a mute: it is the same rule as the re-sync
  banner's fingerprint one surface over. Pinned by `tests/smoke.mjs` §32 — nine assertions, six
  measured breaks, one of which found a flash in the fix's own first draft.
  **And every hidden entry has a way back, because `icsIgnored` was WRITE-ONLY** (2026-12-08):
  four places add a uid — the stepper's `skip` and `event` answers, the long-review sheet's
  per-row dismissal, and `forgetRemovedIcsUids` when she deletes a synced shift — and nothing but
  `clearAll` ever removed one, while `icsPlanFromExisting` drops those uids from **every future
  plan**. The day sheet has no in-place row edit, so correcting a mis-coded synced shift means
  Remove + re-add by hand; the remove records the uid, her hand-typed copy carries no `icsUid`,
  and the feed's version of that shift can then move, change length or be cancelled with none of
  it reaching her while her copy keeps being priced. Settings → **DATA** now names the count and
  offers one *Offer them again* button (`restoreIgnoredIcs`, one row `ics_ignored_restored {n}`).
  Four rules, all load-bearing. **In DATA, never under CALENDAR SYNC** — that section is gated on
  `user` and a nurse who imported an .ics *file* while signed out can fill this set with no feed
  and no account. **A count, never a list** — the set is `{uid:true}` and nothing else, no title
  (Invariant 13) and no date, so the import stepper is the only surface that could name these
  entries and it is exactly the surface they never reach; read the missing list as impossible, not
  as unfinished. **Writing the uid on delete is unchanged** — it is what stopped the re-propose
  loop Courtney reported on 2026-10-14, so this is the other half of that decision and not a
  reversal of it; never make the restore automatic. **It is not the "remove all" the long-review
  sheet refuses**: that one would delete shifts off a list she has not read, while this only
  un-hides and every restored entry still comes back through the stepper to be confirmed — which
  is why the acknowledgement says plainly that a shift she already re-added by hand will come back
  as a second copy. Pinned by `tests/smoke.mjs` §66, whose part B drives the real sync handlers
  twice and asserts the same feed event is suppressed before the tap and reaches the stepper
  after it; a blob key going away is a weaker claim than that and was not enough on its own.
  **An update says what it is about to change, not just how many** (2026-10-09): removals have
  been spelled out by date since the stepper shipped, and updates were one clause —
  `Update 128 that changed?`. On 2026-10-08 that is exactly what one real sync showed: 128 of her
  131 synced shifts had their date, hours or start rewritten, and `ics_import_done` landed **1.8
  seconds** after the stepper opened, because with no new events to classify the stepper opens
  straight on the confirm card and there was nothing on it to read. An update is as wage-affecting
  as a removal — the date picks the paycheck, hours and start pick the differential — so the card
  now carries the kind of change (`3 move to a different day, 125 change time or length.`) and the
  first four spelled out before → after (`Oct 12 → Oct 14; Nov 2, 12h → 24h, 7:00 AM → 7:00 PM
  +124 more`). `icsPlanFromExisting` carries `prevHours`/`prevStart` for this and **nothing
  applies them** — the shift is still rewritten from `hours`/`start`. The kind line comes first on
  purpose: it is the only part that stays readable at 128. **Why those 128 changed is still open**
  (`BACKLOG.md` → P1, unverified) — the disclosure is right under either answer. Pinned by
  `tests/smoke.mjs` §36, whose own overflow assertion was unfalsifiable in its first draft for a
  **second** reason beyond §35's: the sheet is `position:fixed`, so an overflowing child never
  reaches `documentElement.scrollWidth` at all. Measure the block against the sheet.
  **A feed's times are converted to the viewer's clock** (2026-09-28): a trailing `Z` is UTC and a
  `TZID=` names a zone, both converted; a bare value is floating per RFC 5545 §3.3.5 and left as
  written; an unknown zone falls back to as-written rather than dropping the shift. It did not used
  to — "no timezone math" was the written spec, which is correct only when a feed's times already
  sit in the viewer's zone. NurseGrid's do not, so every synced shift landed 4 hours late and the
  error surfaced as a wrong take-home figure. Pinned by `tests/smoke.mjs` §22, which sets its own
  `timezoneId` because CI runners are UTC, where the conversion is the identity.

## Skills

Three project skills encode the rituals that were previously carried in prose here, so an agent
picks them up without being told. Invoke by name (`/ship`) or let the description match the task.

- **`ship`** — deploying. Fetch-before-branch (Invariant 10), run all three suites, PR to the deploy
  branch, then **verify with a marker against badgebudget.com** — the old github.io URL 301s with an
  empty 162-byte body, so anything grepping it for content can never see the change. Also the
  deployed-bytes-vs-branch diff, and the Invariant 11 branch rules.
- **`wage-core`** — anything touching a displayed dollar figure. Names the five decisions inside the
  math (OT stacks on the differential-inclusive rate; FICA on gross while income tax uses
  gross-minus-pretax; custom bonus is flat; display-only pre/post caps), then the protocol: baseline
  probes, a new assertion for the changed behaviour, and the equality assertion against the
  *deployed* build. Refuses the nightly loop.
- **`cos`** — the chief of staff: the brief, capturing an idea, recording a decision, the intro to
  the committee, and the nightly and Sunday-cabinet passes. See Operating committee.
- **`harness`** — driving the app for real. Rebuild, run, add an assertion, and the rule that every
  new assertion is negative-tested — plus the three ways that check lies (an aborted run is not a
  failed assertion; a short timeout caps `page.goto` and fakes a clean sweep; patch a copy, never
  the working tree) and `SMOKE_ONLY` for re-running just the affected sections. Covers the dev-build console diagnostic and what is still missing.

## Ops dashboard (detail: `docs/project-notes.md` → Ops dashboard)

`/ops.html` is the live console (feedback inbox + Devices tab), gated by `is_ops_admin()` in
Postgres. The nightly also republishes the batched dashboard artifact
`https://claude.ai/code/artifact/1dc2d599-258e-4cd9-bf0c-8cc1f0ae3f0e` after GROOM
(`dashboard_snapshot.sql` → `.mjs`; carry the `db`+`downloads` capabilities forward). **Every
activation figure computed since 2026-09-07 is inflated** by harness and bot rows until the device
classifier is fixed — re-baseline before quoting one. Exclude Playwright's `iPhone OS 15_0` +
`Version/18.0` pair and `nostore-%` ids.

## Deployment

- GitHub Pages via `deploy.yml`, on push to the deploy branch (and to `main`/`master`, which don't
  exist yet). The publish set is exactly `index.html`, `pdf.worker.min.js`, `privacy.html`, `ops.html`, `CNAME`
  — anything else silently 404s, and `check_build.mjs` derives the set from the workflow and
  asserts it exactly (in both directions: a missing file 404s, an accidental one ships publicly),
  **and asserts that `_site` is the directory the Pages step actually uploads** — `path: '.'` there
  publishes the whole repository with every `cp` line untouched (2026-11-28). **CI** (`.github/workflows/ci.yml`, added 2026-09-07) gates pull requests — a
  `gate` job running `scripts/check_build.mjs` (Babel-parses the JSX block and mechanically asserts
  Invariants 1, 2, 4, 5, 6, 8 and 9) plus `scripts/test_groom_seed.mjs`, and a `smoke` job running
  `tests/smoke.mjs` on an iPhone 13 profile. **Both are required status checks** as of 2026-09-07
  via the `deploy gate` ruleset (Settings → Rules), which targets `claude/migrate-to-github-deploy-3F5RD`
  and also restricts deletion and non-fast-forward pushes. A red run now blocks the merge, and because
  required checks apply to pushes too, a direct push of an unchecked commit to the deploy branch is
  rejected — the "a JSX error ships live" hole is closed. Repository admin is on the bypass list, so
  the owner keeps an emergency override. **Auto-merge is enabled** repo-wide: a PR with auto-merge
  turned on lands itself the moment both checks go green.
- **Custom domain** badgebudget.com at Porkbun; `badgebudget.app`, `shiftstogo.com` and
  `shiftstogo.app` redirect to it. DNS is 4 A + 4 AAAA records to GitHub Pages plus a `www` CNAME.
  Registrar details, renewals, kept records: `docs/domains.md`.
- Deploy branch `claude/migrate-to-github-deploy-3F5RD`. Ship = PR → squash-merge → ~1–2 min → confirm
  at `https://badgebudget.com/index.html?cb=N` with a marker unique to the change.
- **Agents merge their own PRs.** Open PRs to the deploy branch **ready (never draft)** and enable
  **auto-merge (squash)** in the same step — this overrides the platform's draft-PR default. Never
  ask the owner to merge; the two required checks are the gate. **Pay-math, database and security
  changes merge by tier** (owner decision 2026-10-12, replacing 10-03's "they all wait for him"):
  on their own when the change moves no dollar figure (equality check green), is additive (RLS on,
  probe passing) or tightens access; to him when it moves a figure — with a before → after card of
  3 example paychecks in the PR body — or drops/rewrites data, or loosens access. Legal text always
  goes to him. Classification is by rule: a diff inside an `@core` region is number-moving until
  the equality check proves otherwise. Table: `docs/leadership.md` → *Approval tiers*.
- Delete merged branches; never the open PR heads or the two protected branches (Invariant 11).
- **A merge is not a deploy. From 2026-10-06 to 2026-10-09 that was literal, and it cost four
  nights.** **RESOLVED 2026-10-09 12:02:47 UTC**: the owner cancelled run 168, run **177**
  (`b468e5d`) completed `success` **18 seconds later** at 12:03:05, and `deploy_watch.mjs` reads
  `LIVE` — all **ten** merged-but-unshipped commits (#150 through #160) shipped in that one
  deploy. **And the thing that made it possible is now fixed too**, 2026-10-09 13:28 UTC: the
  owner set `cancel-in-progress: true` on the `pages` concurrency group (`f1aa7a6`, #162), so the
  next merge cancels a stuck holder and deploys itself — a stall costs one cycle instead of every
  deploy after it. **That does not retire the operating rule — treat every merge as unshipped
  until `node scripts/deploy_watch.mjs` says `LIVE`**; `cancel-in-progress` bounds how long a
  stall lasts, it does not make a merge a deploy, and the live check, not the green check, is what
  caught this on night one and every night after. (The expectation below that the commit carrying
  the flip would itself self-clear the queue was never tested: run 168 was cancelled eighty-one
  minutes before #162 merged, so the queue was already empty.) The history below is kept
  because the lesson is the four-night detection gap and the three nights of guessing, not the
  button that ended it. Run **168** (`a64348b`,
  PR #150) had sat `status:"waiting"` with its one `deploy` job `waiting` since 2026-10-06 08:49:27
  — the status Actions uses for a **deployment protection rule** on the `github-pages` environment,
  which the job declares. Because `concurrency: group:"pages"` holds the group, everything merged
  behind it is stuck too: runs 169 and 170 `cancelled`, run 171 `pending` with zero jobs created.
  As of 2026-10-07 badgebudget.com serves the pre-#150 bytes and **four merged, green changes are
  unshipped**. Nothing in this repo can clear it. **2026-10-09, fourth night: run 168 has now been
  `waiting` for ~72 hours and NINE merged green commits are unshipped** (#150, #151, #152, #153,
  #154, #155, #157, #158, #159), two of which change `index.html`. Run 176 (`078a4d8`) is
  `pending` with zero jobs; 169–175 are all `cancelled`. `deploy_watch.mjs` places the live
  `index.html` at `41d2549` (2026-10-05) with `privacy.html`, `ops.html` and `CNAME` all current,
  so the site is healthy and only stale. The owner step is
  unchanged and is one click: **Cancel workflow on run 168.**
  **The cause was read from the API on 2026-10-08 and it is NOT what the three nights before it
  guessed.** `GET /actions/runs/37438695953/pending_deployments` returns `wait_timer: 0` and
  `reviewers: []` — **no required reviewer, no wait timer**. So there is nothing to approve and no
  *Review deployments* button to press; the earlier advice in this file to approve it, or to remove
  a reviewer under Settings → Environments, was wrong and pointed at a control that does not exist.
  (The environments REST API is 403 through this session's proxy, which is why it stayed a guess
  for three nights; `pending_deployments` is an Actions path and is permitted — reach for that one.)
  It is an **orphaned pending deployment**: a run holding the `pages` concurrency group that can
  never start and can never be released. **The fix is to CANCEL run 168**, which frees the group;
  the next run then checks out the branch head and ships everything at once.
  **The structural fix is `cancel-in-progress: true`** on `deploy.yml`'s `pages` concurrency group.
  `false` (GitHub's starter default, written for busy repos with slow production deploys) makes any
  stuck run a permanent blocker of every deploy after it. With `true` the next merge cancels the
  holder and deploys itself, so a stall costs one cycle instead of all of them. What is given up is
  small here — the job is `cp` of five files plus the Pages upload, ~20s end to end, and anything
  interrupted is redone by the newer run seconds later. **Applied 2026-10-09 by the owner** (`f1aa7a6`, #162) — it needed
  him because editing a workflow file is blocked for agent sessions in this sandbox. Written down here rather than left in `BACKLOG.md` because it is now a
  standing property of this repo's deploy path and it is **Invariant 9's blast shape arriving by a
  different door** — everything merged after that point sits unshipped while looking merged. Treat
  every merge as unshipped until a live check against badgebudget.com says otherwise; that step,
  not the green check, is what caught this.
  **A failed deploy whose UPLOAD succeeded is an artifact-metadata race — recover with
  `workflow_dispatch`, never with `rerun-failed-jobs`** (2026-12-05). Run 47500050076 uploaded
  `github-pages` at 08:37:27.5 and `deploy-pages@v4` read its metadata 280ms later and found
  **zero**; the artifact was present and unexpired the whole time, and the action's own message
  names a GitHub-side issue. `rerun-failed-jobs` re-runs the job *including the upload*, so attempt
  2 produced a second artifact of that name and the step then failed with *"Multiple artifacts named
  `github-pages`"* — a state every further re-run makes worse, which turns a retryable failure into
  a permanent one. `deploy.yml` carries `workflow_dispatch`, so
  `gh api -X POST repos/{owner}/{repo}/actions/workflows/deploy.yml/dispatches -f ref=claude/migrate-to-github-deploy-3F5RD`
  starts a clean run on the branch tip: one artifact, no deletions, no empty commit, no history
  rewritten. That shipped `bd0fe42` and cost one cycle. This is the **fourth** way this path has
  failed with every check green, so it is written here rather than in `BACKLOG.md`.
  **It recurred 2026-12-09 and cost THREE runs, not one, so do not read "one cycle" as the
  expected price.** `7296de6` (#248) failed on the push trigger at 20:50:27 (upload finalized,
  artifact ID 16333687281, 495,048 bytes; metadata read **324ms** later → `Found 0 artifact(s)`),
  the first `workflow_dispatch` failed identically 55 seconds later (ID 16333356605, **211ms**),
  and the second dispatch succeeded. githubstatus.com read *All Systems Operational* throughout,
  so the status page is not the thing to check. **This is:** `gh api
  repos/{owner}/{repo}/actions/runs/{run_id}/artifacts` — both failed runs returned
  `total_count: 1` with `expired: false` **afterwards**, which is how the race is told apart from
  a genuinely missing artifact and is the only cheap signal that re-dispatching is the right move
  rather than a hunt. Each dispatch is its own run with its own artifact, so repeating it carries
  none of the "Multiple artifacts named `github-pages`" hazard that `rerun-failed-jobs` creates —
  that rule is unchanged and is still the one that matters. Keep dispatching; it is not a hunt and
  it does not compound.
  **Since 2026-10-08 that check is one command: `node scripts/deploy_watch.mjs`.** It replaces the
  per-change `curl … | grep -c <marker>` ritual, which only ever worked when you already knew which
  string was new, said nothing at all on a night that shipped no new string, and "passed" against
  the ~162-byte github.io redirect body. Because `deploy.yml` copies the publish set verbatim the
  served file is byte-for-byte a git blob, so the watch sha256s `index.html`, `privacy.html`,
  `ops.html` and — since 2026-11-18 — `pdf.worker.min.js` against the deploy branch's own history
  and reports which commit is live — `BEHIND`
  names it and counts the unshipped changes. `UNKNOWN_BUILD` is deliberately **not** green: a
  build it cannot place is a check that could not be established, the same rule `silence_watch`'s
  `UNKNOWN` encodes. It also checks `CNAME`, the one Invariant 8 failure that is a total outage
  rather than a stale page.

## Autonomous nightly loop

**Routine** `BadgeBudget nightly (fresh session, fail-loud)` — id `trig_016Q4eZdanDoaVWzydPcGKpZ`,
cron `37 7,19 * * *` UTC (twice daily since 2026-12-09, ≈02:37 and 14:37 ET; was `0 8 * * *`), model pinned to `claude-opus-5`, **rebuilt 2026-09-20**. It fires
a **fresh session per run** and carries `notifications: {push, email}` at the Routine level. Its
prompt says to read this file and then follow `docs/nightly/playbook.md`, so keep both self-sufficient.

The Routine was rebuilt after its predecessor sat silently disabled for three days; the design
reasons (fresh session for Routine-level notifications, commit every night as the heartbeat, verify
against badgebudget.com, run the committed suites) are in `docs/project-notes.md` → Autonomous
nightly loop. It refuses wage core by name, never re-adds a swap-board CTA or "anonymously" copy,
skips a queue item that overlaps an open PR's region of `index.html`, and honours `DRY RUN` in the
fire input by stopping after the gate.

**Since 2026-12-09 the loop is a self-improving enhancement flow, and its instructions live in
`docs/nightly/playbook.md`, not here** (owner call: the app has one quiet user, and 34 straight
nights of gate-hardening had shipped nothing she could see). Each run is
**pulse → ideate → pick → build → gate → ship → blind eval → retro**: it ships one user-visible
enhancement from `docs/nightly/ideas.md` (a scored pool, max 12), a fresh subagent that sees only
the persona, a one-sentence bet and the ask it answers (`docs/personas/asks.json`, since
2026-12-22) grades it pass/fail per acceptance line and 1–10 in the harness, a second one runs the
canaries (`docs/personas/canaries.json`), and the run appends a row to
`docs/nightly/scorecard.md` (the heartbeat) and makes at most one edit to the playbook's
*Rules learned*, citing the rows behind it. The playbook's **Fixed** section (the contract: every
invariant above, no wage core, swap board quiet, no change that could lose a saved shift) is
hash-pinned by `scripts/nightly_check.mjs`, which also caps every file the loop owns. Thirteen
breaks were measured against it, and two of them were mis-aimed until re-run, so read its output
rather than trusting it. The loop may not edit the Fixed section, the checker, the Routine's prompt
or the Invariants section. The groom diary is retired: `BACKLOG.md` stays as the defect queue and
the `## Needs a dedicated session` list, but the nightly no longer writes a dated groom block into
it. The chief-of-staff nightly pass and its CABINET MISSED line are not part of the loop; `/cos`
still works on demand.

## Harness hooks

`.claude/settings.json` runs `scripts/hooks/pre_push_gate.mjs` before any `git push` an agent
issues. It blocks (exit 2) unless HEAD contains `origin/claude/migrate-to-github-deploy-3F5RD`
(Invariant 10, fetched fresh — a failed fetch blocks too) and `scripts/check_build.mjs` passes.
A fresh container has no Babel, so the first push is blocked with the install line
(`npm install --no-save @babel/standalone@7.24.7`); run it and push again. Branch deletions pass
through. It sees only agent pushes; CI stays the binding gate.

A **SessionStart** hook (`scripts/hooks/session_start_cos.mjs`, since 2026-10-12) prints the
operating committee's live threads into every new session, with the `Thread:` trailer and inbox
rule. It never blocks; a missing `docs/cos/now.md` prints nothing, and since 2026-12-03 **any**
failure prints nothing rather than only a failed read.
**It no longer keeps its own copy of the thread pattern** (2026-12-03). It did, and the copy had
drifted from the cap `scripts/cos_check.mjs` enforces — measured in both directions: the hook
required an em-dash, so T3 written with a plain hyphen was silently dropped and every session was
told there were **2** live threads while the cap stayed green; and the hook scans the whole file
while the cap sections it, so a fourth real thread under `## Parked` was printed here as a 4th
live thread and was invisible to the cap. It imports `threadsIn()` now, so the thing that
announces threads and the thing that caps them cannot disagree. Its output is byte-identical
today — verified by running it.

## Supabase (detail: `docs/project-notes.md` → Supabase)

- Project `mnnlgcxnvodjwlhhiphq`, free tier, **the only project** — it holds real users' pay
  history, so audits and migrations run against production. Every table is RLS-enabled.
- `ops_admins` has RLS with **zero policies by design** — don't "fix" the advisor INFO by adding one.
  The `ops_*` functions must never appear in the advisor's `anon`-executable list.
- `ical-proxy` accepts the public anon key (`security-08`) — an open relay until the handler checks
  `role === 'authenticated'` (hardening session).
- MCP: `.mcp.json` runs `@supabase/mcp-server-supabase@0.13.0` over stdio with `SUPABASE_ACCESS_TOKEN`
  from the environment, **pinned and `--read-only`** (2026-10-01): every session can query
  production, none can write to it by accident. Read-only blocks writes, **not RLS bypass** — queries
  run as `supabase_read_only_user`, which is not a superuser but has `rolbypassrls` and
  `pg_read_all_data` (checked 2026-10-03: sees every `user_data` row), so they can't show what a user
  sees; use `scripts/ops_gate_probe.sql` for that. Writes (migrations, function patches) go through the Management API (`database/query`,
  `config/auth`, `advisors/*`) in a dedicated session; Node fetch needs
  `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt`. Bump the pin deliberately.
- Re-read headroom figures before quoting them; old ones in the notes have drifted before.

## Testing (detail: the `harness` skill and `docs/project-notes.md` → Testing)

`node scripts/check_build.mjs` (gate, 21 checks, ~2.9s — it parses each source once and shares
the tree across all 30 walks, and the summary prints that count), `node scripts/test_check_build.mjs` (242, the
gate's own meta-test — roster + 188 deliberate breaks + 45 GREENS that must stay green, one per check and one per `must()` where a
check holds several, with the failing check's label pinned where checks share a tag, and a row may
also pin a FIGURE in the gate's output; ~22min in this container sharing CPU with the smoke
run, ~4m15s on an idle one; not in CI yet),
`node scripts/test_groom_seed.mjs` (33),
`node scripts/test_dashboard_snapshot.mjs` (44, the ops dashboard's event inventory — pure logic,
no browser, no network, **not in CI yet** for the same one-line reason as the gate meta-test; nine
measured breaks, and case 30 runs the regex it replaced and requires it to come back short, so
"simplify this back to a grep" fails there rather than silently dropping eight event names),
`node tests/core.test.mjs` (223, the extracted core, no browser — 24 of those are a mutation
band that re-runs the suite against a one-line break of the core and requires it to be caught, so
since 2026-12-02 this file also answers whether its own assertions can fail; ~1.7s), `node tests/smoke.mjs` (Playwright, 2203,
iPhone 13 — §58 is its own roll-call: 111 declared sections, and a section that never ran or
asserted nothing fails the suite; since 2026-12-01 it also holds the **condition guard**, so an
assertion whose condition is not a boolean — above all an un-awaited Promise, which is truthy and
therefore permanently green — is recorded as a FAILURE rather than a pass). `tests/equality.mjs` is the wage-core check against
the **deployed** build — by hand only, needs network. Every new assertion is negative-tested. Scratch
copies point `SUPABASE_URL` at `.invalid` so the harness can never write to production analytics —
**gated since 2026-11-27**, derived from the writes rather than grepped for; before that, seven edits
that put the suite back on production left the gate green, including the neutraliser neutered to the
identity function and the neutral host repointed at the real project.
**A fixture that COMPUTES its dates is one too, and the month boundary is where it expires**
(2026-12-30). §99's day picker walked forward from today for two Tue-Thu days and `break`ed the
moment the walk left the current month, so on the last days of any month fewer than two candidates
remained, the band short-circuited to its own guard row, and **27 of its 51 assertions silently
stopped running** — measured 2026-12-30 (`["2026-12-31"]`) and confirmed byte-identical on the
deploy tip before anything was changed, so it was the fixture and no build. Its five siblings
(§§94, 95, 96, 97, 102) all read `.cell[data-date]` off the RENDERED grid, and §99 was the only
band that did not: a fixture that ASKS the grid cannot disagree with it about which days exist,
where one that computes has to get the month boundary, the zone and the grid's own extent right.
It asks now, and the guard row was negative-tested from the other side (an impossible weekday
window still reds it, naming `[]`) so the band cannot go quiet again.
**A fixture pinned to a calendar date is a test with an expiry date on it** (2026-12-20). §83
seeded `payPeriodStart: '2026-12-06'` with its shifts on 12-07..12-12 and the app renders the pay
period that **contains today**, so that fortnight was the visible paycheck from 12-06 to 12-19 and
stopped being it at midnight: all twelve of the band's rows went red with `note=false` on a commit
whose CI had been **green at 2026-12-19T21:09Z**, and the unmodified deploy tip failed identically,
so it was the fixture and no build. It is anchored to today now — and the anchor is read in the
**browser's** timezone with `Intl.DateTimeFormat(..., {timeZone:'America/New_York'})`, never Node's,
which is the other half of the same trap (§68's, arriving in a fixture rather than in the app): the
runner is UTC and the context is New York, so for five hours every night Node's "today" is already
tomorrow in the page — at the moment this was written Node read 2026-12-20 and the page read
2026-12-19, so anchoring to Node's date would have re-broken the band in exactly the window the
nightly loop runs in. Day arithmetic goes through `Date.UTC`, which carries month and year overflow
and cannot be moved by a DST transition. The two surviving pinned seeds (`payPeriodStart:
'2026-09-07'` at smoke.mjs:2737 and :2847) are pattern-CYCLE fixtures whose metrics are computed
over the cycle rather than over the period containing today, which is why they have not expired.
**And the claim above that only two pinned seeds survived was WRONG — there were NINE more, in five
bands, and they all expired on the same morning** (2027-01-01). Every band that opens a day sheet
finds its cell with `.cell[data-date="<key>"]`, and that grid is a **moving window**: measured that
day it renders **2026-10-01 to 2028-01-31**, three months back and twelve forward, 488 cells.
§§72, 73, 74, 81, 84 and 85 each pinned a September 2026 key — which sat in the *first* rendered
month on 2026-12-31 and fell out of it when the month turned. The cost was not a clean failure:
**75 assertions went red on the unmodified deploy branch** and §81 took the whole run down with
`Cannot read properties of null (reading 'querySelector')`, so **sections 82 onward never ran at
all** — an aborted run, not a failed assertion, which is the first way this rig lies about itself
(the `harness` skill's own first rule). Nothing caught it because the deploy branch's CI had last
run the night before, green; the expiry is triggered by the calendar, not by a commit. Fixed
2027-01-01 by deriving all nine from today in **one** place (`dayKeyAt`/`nextDowOff`/`dayRunFrom`
at the top of `tests/smoke.mjs`) rather than in five copies that can each rot on their own day:
anchored in the BROWSER's zone and never Node's (the runner is UTC, the contexts are New York, so
for five hours every night Node's "today" is already tomorrow in the page — which is the window the
nightly loop runs in), arithmetic through `Date.UTC`, and **forward only, never more than a week
out**, so a forward search across a 16-month grid cannot meet the month boundary that expired
§99's picker. The day of the WEEK is preserved wherever a band had one, because §85's `pays more`
tag renders only on a weekend and wraps a row from 45 to 69px — §89 row F failed a correct build on
exactly that in 2026-12-26. §72 carries the **window guard**: one row that names the grid's own
extent, so the next time the window moves it says so in one legible line instead of 75 `null`s
(negative-tested both ways — restoring the old key reds it reading
`seeded ["2026-09-10",…] vs grid 2026-10-01..2028-01-31 (488 cells)`, and removing the app's
weekend offer still reds 27 rows across §§81/84/85, so the repair did not make them pass for the
wrong reason). **The pinned dates that remain are deliberate and are inputs to PURE functions** —
`weekendSuggestion('2026-09-05', …)` in §84 and the two pattern-CYCLE `payPeriodStart` seeds — none
of which asks the app to paint a cell.
Not in git: the swap-matching suite and `rls_audit.js`, so those Done-log figures are unreproducible.

## Open items

`BACKLOG.md` is the work queue. The older narrative list (agent gateway, scaling, open PRs, merged
branches to delete, consent-screen payoff) is in `docs/project-notes.md` → Open items.
